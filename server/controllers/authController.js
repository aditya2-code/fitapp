const User = require('../models/User');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const generateToken = require('../utils/generateToken');

// ─────────────────────────────────────────────────────────────
// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
// ─────────────────────────────────────────────────────────────
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // ── 1. Validate input fields ───────────────────────────
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please fill in all fields' });
    }

    // ── 2. Check if email is already registered ────────────
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email is already registered' });
    }

    // ── 3. Hash the password ───────────────────────────────
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // ── 4. Create the user in the database ─────────────────
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    // ── 5. Return the new user + token ─────────────────────
    res.status(201).json({
      _id:            user._id,
      name:           user.name,
      email:          user.email,
      profilePicture: user.profilePicture,
      fitnessGoals:   user.fitnessGoals,
      metrics:        user.metrics,
      token:          generateToken(user._id),
    });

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
    const { email, password } = req.body;

    // ── 1. Validate input fields ───────────────────────────
    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    // ── 2. Find user by email ──────────────────────────────
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // ── 3. Compare entered password with hashed password ───
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // ── 4. Return user data + token ────────────────────────
    res.status(200).json({
      _id:            user._id,
      name:           user.name,
      email:          user.email,
      profilePicture: user.profilePicture,
      fitnessGoals:   user.fitnessGoals,
      metrics:        user.metrics,
      token:          generateToken(user._id),
    });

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
    // req.user is attached by the protect middleware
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

        // Random credentials the guest never sees
        const email    = `guest_${crypto.randomBytes(8).toString('hex')}@guest.fitapp.local`;
        const password = crypto.randomBytes(16).toString('hex');
        const salt     = await bcrypt.genSalt(10);
        const hashed   = await bcrypt.hash(password, salt);

        const user = await User.create({
            name,
            email,
            password: hashed,
            isGuest: true,
            guestExpiresAt: new Date(Date.now() + GUEST_DAYS * 24 * 60 * 60 * 1000),
        });

        res.status(201).json({
            _id:            user._id,
            name:           user.name,
            email:          user.email,
            isGuest:        true,
            profilePicture: user.profilePicture,
            fitnessGoals:   user.fitnessGoals,
            metrics:        user.metrics,
            token:          generateToken(user._id, `${GUEST_DAYS}d`),
        });

    } catch (error) {
        console.error('Guest login error:', error.message);
        res.status(500).json({ message: 'Server error during guest login' });
    }
};

module.exports = { registerUser, loginUser, getMe, guestLogin };