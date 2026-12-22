const User             = require('../models/User');
const Otp              = require('../models/Otp');
const bcrypt           = require('bcryptjs');
const crypto           = require('crypto');
const generateToken    = require('../utils/generateToken');
const { sendOtpEmail } = require('../utils/sendEmail');

const OTP_TTL_MS   = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

// ── Helpers ───────────────────────────────────────────────────
const normalizeEmail = (email) =>
    typeof email === 'string' ? email.trim().toLowerCase() : '';

const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

const hashOtp = (otp) =>
    crypto.createHash('sha256').update(String(otp).trim()).digest('hex');

const otpHashesMatch = (inputOtp, storedHash) => {
    const a = Buffer.from(hashOtp(inputOtp), 'hex');
    const b = Buffer.from(storedHash, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
};

const formatAuthResponse = (user, extra = {}) => ({
    _id:             user._id,
    name:            user.name,
    email:           user.email,
    profilePicture:  user.profilePicture,
    fitnessGoals:    user.fitnessGoals,
    metrics:         user.metrics,
    isEmailVerified: user.isEmailVerified,
    token:           generateToken(user._id, extra.expiresIn),
    ...(extra.isGuest ? { isGuest: true } : {}),
});

const verifyOtpRecord = async (email, purpose, otp) => {
    const record = await Otp.findOne({ email, purpose });
    if (!record) {
        return { ok: false, status: 400, message: 'No active OTP found. Please request a new code.' };
    }

    if (record.expiresAt.getTime() < Date.now()) {
        await record.deleteOne();
        return { ok: false, status: 400, message: 'OTP has expired. Please request a new code.' };
    }

    if (record.attempts >= MAX_ATTEMPTS) {
        await record.deleteOne();
        return { ok: false, status: 429, message: 'Too many invalid attempts. Please request a new OTP.' };
    }

    if (!otpHashesMatch(otp, record.otpHash)) {
        record.attempts += 1;
        if (record.attempts >= MAX_ATTEMPTS) {
            await record.deleteOne();
            return { ok: false, status: 429, message: 'Too many invalid attempts. Please request a new OTP.' };
        }
        await record.save();
        const remaining = MAX_ATTEMPTS - record.attempts;
        return {
            ok:      false,
            status:  400,
            message: `Invalid OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        };
    }

    return { ok: true, record };
};

// ─────────────────────────────────────────────────────────────
// @desc    Step 1 of signup: validate details & email 6-digit OTP
// @route   POST /api/auth/register/send-otp
// @access  Public
// ─────────────────────────────────────────────────────────────
const sendRegisterOtp = async (req, res) => {
    try {
        const name         = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        const email        = normalizeEmail(req.body.email);
        const password     = typeof req.body.password === 'string' ? req.body.password : '';
        const fitnessGoals = Array.isArray(req.body.fitnessGoals) ? req.body.fitnessGoals : [];

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Please fill in all fields' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'Email is already registered' });
        }

        const salt         = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);
        const otp          = generateOtp();

        await Otp.findOneAndUpdate(
            { email, purpose: 'register' },
            {
                $set: {
                    email,
                    purpose:   'register',
                    otpHash:   hashOtp(otp),
                    payload:   { name, passwordHash, fitnessGoals },
                    attempts:  0,
                    expiresAt: new Date(Date.now() + OTP_TTL_MS),
                },
            },
            { upsert: true, returnDocument: 'after' }
        );

        let delivery;
        try {
            delivery = await sendOtpEmail({ to: email, otp, purpose: 'register' });
        } catch (emailErr) {
            await Otp.deleteOne({ email, purpose: 'register' });
            console.error('Register OTP email error:', emailErr.message);
            return res.status(emailErr.statusCode || 500).json({
                message: emailErr.statusCode === 503
                    ? emailErr.message
                    : process.env.NODE_ENV !== 'production'
                        ? `Failed to send verification email: ${emailErr.message}`
                        : 'Failed to send verification email. Please try again.',
            });
        }

        return res.status(200).json({
            message: delivery.devFallback
                ? 'OTP generated (dev mode: check server console for code).'
                : 'Verification OTP sent to your email.',
            email,
            devFallback: Boolean(delivery.devFallback),
        });
    } catch (error) {
        console.error('Send register OTP error:', error.message);
        res.status(500).json({ message: 'Server error while sending OTP' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc    Step 2 of signup: verify OTP and create the user account
// @route   POST /api/auth/register/verify-otp
// @access  Public
// ─────────────────────────────────────────────────────────────
const verifyRegisterOtp = async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const otp   = typeof req.body.otp === 'string' || typeof req.body.otp === 'number'
            ? String(req.body.otp).trim()
            : '';

        if (!email || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({ message: 'Please provide your email and the 6-digit OTP' });
        }

        const check = await verifyOtpRecord(email, 'register', otp);
        if (!check.ok) {
            return res.status(check.status).json({ message: check.message });
        }

        const { record } = check;
        const { name, passwordHash, fitnessGoals } = record.payload || {};

        if (!name || !passwordHash) {
            await record.deleteOne();
            return res.status(400).json({ message: 'Registration session expired. Please start again.' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            await record.deleteOne();
            return res.status(400).json({ message: 'Email is already registered' });
        }

        const user = await User.create({
            name,
            email,
            password:        passwordHash,
            fitnessGoals:    Array.isArray(fitnessGoals) ? fitnessGoals : [],
            isEmailVerified: true,
        });

        await record.deleteOne();

        return res.status(201).json(formatAuthResponse(user));
    } catch (error) {
        console.error('Verify register OTP error:', error.message);
        res.status(500).json({ message: 'Server error during OTP verification' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc    Send OTP for password reset
// @route   POST /api/auth/forgot-password
// @access  Public
// ─────────────────────────────────────────────────────────────
const sendPasswordResetOtp = async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        if (!email) {
            return res.status(400).json({ message: 'Please enter your email address' });
        }

        const genericMessage = 'If an account exists for that email, a reset OTP has been sent.';
        const user = await User.findOne({ email });

        if (!user || user.isGuest) {
            return res.status(200).json({ message: genericMessage });
        }

        const otp = generateOtp();

        await Otp.findOneAndUpdate(
            { email, purpose: 'reset_password' },
            {
                $set: {
                    email,
                    purpose:   'reset_password',
                    otpHash:   hashOtp(otp),
                    payload:   null,
                    attempts:  0,
                    expiresAt: new Date(Date.now() + OTP_TTL_MS),
                },
            },
            { upsert: true, returnDocument: 'after' }
        );

        let delivery;
        try {
            delivery = await sendOtpEmail({ to: email, otp, purpose: 'reset_password' });
        } catch (emailErr) {
            await Otp.deleteOne({ email, purpose: 'reset_password' });
            console.error('Reset OTP email error:', emailErr.message);
            return res.status(emailErr.statusCode || 500).json({
                message: emailErr.statusCode === 503
                    ? emailErr.message
                    : process.env.NODE_ENV !== 'production'
                        ? `Failed to send reset email: ${emailErr.message}`
                        : 'Failed to send reset email. Please try again.',
            });
        }

        return res.status(200).json({
            message: delivery.devFallback
                ? 'Reset OTP generated (dev mode: check server console for code).'
                : genericMessage,
            devFallback: Boolean(delivery.devFallback),
        });
    } catch (error) {
        console.error('Forgot password error:', error.message);
        res.status(500).json({ message: 'Server error while requesting password reset' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc    Reset password using email + 6-digit OTP
// @route   POST /api/auth/reset-password
// @access  Public
// ─────────────────────────────────────────────────────────────
const resetPasswordWithOtp = async (req, res) => {
    try {
        const email       = normalizeEmail(req.body.email);
        const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
        const otp         = typeof req.body.otp === 'string' || typeof req.body.otp === 'number'
            ? String(req.body.otp).trim()
            : '';

        if (!email || !/^\d{6}$/.test(otp) || !newPassword) {
            return res.status(400).json({ message: 'Email, 6-digit OTP, and new password are required' });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const check = await verifyOtpRecord(email, 'reset_password', otp);
        if (!check.ok) {
            return res.status(check.status).json({ message: check.message });
        }

        const user = await User.findOne({ email });
        if (!user || user.isGuest) {
            await check.record.deleteOne();
            return res.status(404).json({ message: 'Account not found' });
        }

        const salt    = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        user.isEmailVerified = true;
        await user.save();

        await check.record.deleteOne();

        return res.status(200).json({
            message: 'Password reset successfully. You can now sign in.',
        });
    } catch (error) {
        console.error('Reset password error:', error.message);
        res.status(500).json({ message: 'Server error while resetting password' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc    Legacy direct register endpoint (kept for API compatibility)
// @route   POST /api/auth/register
// @access  Public
// ─────────────────────────────────────────────────────────────
const registerUser = async (req, res) => {
    try {
        const { name, password, fitnessGoals } = req.body;
        const email = normalizeEmail(req.body.email);

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Please fill in all fields' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'Email is already registered' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = await User.create({
            name:         name.trim(),
            email,
            password:     hashedPassword,
            fitnessGoals: Array.isArray(fitnessGoals) ? fitnessGoals : [],
        });

        res.status(201).json(formatAuthResponse(user));
    } catch (error) {
        console.error('Register error:', error.message);
        res.status(500).json({ message: 'Server error during registration' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc    Login existing user
// @route   POST /api/auth/login
// @access  Public
// ─────────────────────────────────────────────────────────────
const loginUser = async (req, res) => {
    try {
        const { password } = req.body;
        const email = normalizeEmail(req.body.email);

        if (!email || !password) {
            return res.status(400).json({ message: 'Please provide email and password' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        res.status(200).json(formatAuthResponse(user));
    } catch (error) {
        console.error('Login error:', error.message);
        res.status(500).json({ message: 'Server error during login' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc    Get currently logged-in user's data
// @route   GET /api/auth/me
// @access  Private (requires token)
// ─────────────────────────────────────────────────────────────
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        res.status(200).json(user);
    } catch (error) {
        console.error('GetMe error:', error.message);
        res.status(500).json({ message: 'Server error' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc    Create a temporary guest account from just a name
// @route   POST /api/auth/guest
// @access  Public
// ─────────────────────────────────────────────────────────────
const GUEST_DAYS = 7;

const guestLogin = async (req, res) => {
    try {
        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

        if (name.length < 2 || name.length > 30) {
            return res.status(400).json({ message: 'Name must be 2 to 30 characters' });
        }

        const email    = `guest_${crypto.randomBytes(8).toString('hex')}@guest.fitapp.local`;
        const password = crypto.randomBytes(16).toString('hex');
        const salt     = await bcrypt.genSalt(10);
        const hashed   = await bcrypt.hash(password, salt);

        const user = await User.create({
            name,
            email,
            password:       hashed,
            isGuest:        true,
            guestExpiresAt: new Date(Date.now() + GUEST_DAYS * 24 * 60 * 60 * 1000),
        });

        res.status(201).json(
            formatAuthResponse(user, { isGuest: true, expiresIn: `${GUEST_DAYS}d` })
        );
    } catch (error) {
        console.error('Guest login error:', error.message);
        res.status(500).json({ message: 'Server error during guest login' });
    }
};

module.exports = {
    registerUser,
    sendRegisterOtp,
    verifyRegisterOtp,
    sendPasswordResetOtp,
    resetPasswordWithOtp,
    loginUser,
    getMe,
    guestLogin,
};
