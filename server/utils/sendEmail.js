const nodemailer = require('nodemailer');

let cachedTransporter = null;

const getEmailConfig = () => {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    if (!user || !pass) return null;

    const host   = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port   = Number(process.env.SMTP_PORT) || 587;
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const from   = process.env.EMAIL_FROM || `FITAPP <${user}>`;

    return { host, port, secure, auth: { user, pass }, from };
};

const getTransporter = (config) => {
    if (!cachedTransporter) {
        cachedTransporter = nodemailer.createTransport({
            host:   config.host,
            port:   config.port,
            secure: config.secure,
            auth:   config.auth,
        });
    }
    return cachedTransporter;
};

const sendOtpEmail = async ({ to, otp, purpose }) => {
    const isReset = purpose === 'reset_password';
    const subject = isReset
        ? 'Your FITAPP password reset code'
        : 'Verify your FITAPP email';
    const heading = isReset ? 'Password Reset Code' : 'Verify Your Email';
    const intro   = isReset
        ? 'Use the 6-digit code below to reset your FITAPP password. It expires in 10 minutes.'
        : 'Use the 6-digit code below to finish creating your FITAPP account. It expires in 10 minutes.';

    const config = getEmailConfig();

    if (!config) {
        if (process.env.NODE_ENV !== 'production') {
            console.log(`\n[DEV EMAIL] To: ${to} | Purpose: ${purpose} | OTP: ${otp}\n`);
            return { delivered: false, devFallback: true };
        }
        const err = new Error('Email service is not configured. Please set EMAIL_USER and EMAIL_PASS.');
        err.statusCode = 503;
        throw err;
    }

    const transporter = getTransporter(config);

    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 28px; border: 1px solid #e5e5e5; border-radius: 6px; color: #111;">
            <p style="font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: #666; margin: 0 0 12px;">
                FITAPP
            </p>
            <h2 style="margin: 0 0 12px; font-size: 20px; text-transform: uppercase; letter-spacing: 0.05em;">
                ${heading}
            </h2>
            <p style="font-size: 14px; line-height: 1.5; color: #444; margin: 0 0 24px;">
                ${intro}
            </p>
            <div style="background: #f4f4f2; border: 1px solid #ddd; border-radius: 6px; padding: 18px; text-align: center; margin-bottom: 24px;">
                <span style="font-size: 32px; font-weight: 700; letter-spacing: 0.35em; color: #111;">
                    ${otp}
                </span>
            </div>
            <p style="font-size: 12px; color: #777; margin: 0;">
                If you did not request this code, you can safely ignore this email.
            </p>
        </div>
    `;

    await transporter.sendMail({
        from: config.from,
        to,
        subject,
        text: `${heading}\n\n${intro}\n\nOTP: ${otp}\n\nIf you did not request this, you can safely ignore this email.`,
        html,
    });

    return { delivered: true, devFallback: false };
};

module.exports = { sendOtpEmail };
