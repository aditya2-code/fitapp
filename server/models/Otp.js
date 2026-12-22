const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema(
    {
        email: {
            type:      String,
            required:  true,
            lowercase: true,
            trim:      true,
        },
        purpose: {
            type:     String,
            required: true,
            enum:     ['register', 'reset_password'],
        },
        otpHash: {
            type:     String,
            required: true,
        },
        // Stores pending registration details until OTP is verified
        payload: {
            type:    mongoose.Schema.Types.Mixed,
            default: null,
        },
        attempts: {
            type:    Number,
            default: 0,
        },
        expiresAt: {
            type:     Date,
            required: true,
        },
    },
    { timestamps: true }
);

otpSchema.index({ email: 1, purpose: 1 }, { unique: true });
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Otp', otpSchema);
