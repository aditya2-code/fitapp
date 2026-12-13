const jwt = require('jsonwebtoken');

const generateToken = (userId, expiresIn) => {
    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET,
        { expiresIn: expiresIn || process.env.JWT_EXPIRE || '7d' }
    );
};

module.exports = generateToken;