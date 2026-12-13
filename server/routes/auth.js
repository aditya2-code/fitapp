const express   = require('express');
const rateLimit = require('express-rate-limit');
const router    = express.Router();
const { registerUser, loginUser, getMe, guestLogin } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Max 10 guest accounts per IP per hour
const guestLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many guest sessions. Please try again later.' },
});

router.post('/register', registerUser);
router.post('/login',    loginUser);
router.post('/guest',    guestLimiter, guestLogin);
router.get('/me',        protect, getMe);

module.exports = router;