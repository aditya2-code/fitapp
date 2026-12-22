const express   = require('express');
const rateLimit = require('express-rate-limit');
const router    = express.Router();
const {
    registerUser,
    sendRegisterOtp,
    verifyRegisterOtp,
    sendPasswordResetOtp,
    resetPasswordWithOtp,
    loginUser,
    getMe,
    guestLogin,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Max 10 guest accounts per IP per hour
const guestLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many guest sessions. Please try again later.' },
});

// Max 10 OTP send requests per IP per 15 minutes
const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many OTP requests. Please wait a few minutes.' },
});

// Max 20 OTP verify/reset attempts per IP per 15 minutes
const verifyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many verification attempts. Please try again later.' },
});

router.post('/register',            registerUser);
router.post('/register/send-otp',   otpLimiter,    sendRegisterOtp);
router.post('/register/verify-otp', verifyLimiter, verifyRegisterOtp);
router.post('/forgot-password',     otpLimiter,    sendPasswordResetOtp);
router.post('/reset-password',      verifyLimiter, resetPasswordWithOtp);
router.post('/login',               loginUser);
router.post('/guest',               guestLimiter,  guestLogin);
router.get('/me',                   protect,       getMe);

module.exports = router;
