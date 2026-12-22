const axios      = require('axios');
const nodemailer = require('nodemailer');

let cachedTransporter = null;

const getSmtpConfig = () => {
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
            host:              config.host,
            port:              config.port,
            secure:            config.secure,
            auth:              config.auth,
            connectionTimeout: 10000,
            greetingTimeout:   10000,
            socketTimeout:     10000,
        });
    }
    return cachedTransporter;
};

const parseSender = (rawFrom) => {
    const fallbackEmail = (process.env.EMAIL_USER || '').trim().replace(/^["']|["']$/g, '');
    if (!rawFrom) {
        return { name: 'FITAPP', email: fallbackEmail };
    }
    const cleaned = rawFrom.trim().replace(/^["']|["']$/g, '');
    const match = cleaned.match(/^(.*?)\s*<([^>]+)>$/);
    if (match) {
        return {
            name:  match[1].replace(/^"|"$/g, '').trim() || 'FITAPP',
            email: match[2].trim(),
        };
    }
    return { name: 'FITAPP', email: cleaned };
};

const buildOtpContent = ({ otp, purpose }) => {
    const isReset = purpose === 'reset_password';
    const subject = isReset
        ? 'Your FITAPP password reset code'
        : 'Verify your FITAPP email';
    const heading = isReset ? 'Password Reset Code' : 'Verify Your Email';
    const intro   = isReset
        ? 'Use the 6-digit code below to reset your FITAPP password. It expires in 10 minutes.'
        : 'Use the 6-digit code below to finish creating your FITAPP account. It expires in 10 minutes.';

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

    const text = `${heading}\n\n${intro}\n\nOTP: ${otp}\n\nIf you did not request this, you can safely ignore this email.`;
    return { subject, html, text };
};

// 1. Brevo HTTPS API (recommended on Render Free Tier — works over port 443)
const sendViaBrevo = async ({ to, subject, html, text }) => {
    const sender = parseSender(process.env.EMAIL_FROM || process.env.BREVO_SENDER_EMAIL);
    if (!sender.email) {
        const err = new Error('Set EMAIL_FROM (or EMAIL_USER) to your verified Brevo sender email.');
        err.statusCode = 503;
        throw err;
    }

    try {
        await axios.post(
            'https://api.brevo.com/v3/smtp/email',
            {
                sender,
                to: [{ email: to }],
                subject,
                htmlContent: html,
                textContent: text,
            },
            {
                headers: {
                    'api-key':      process.env.BREVO_API_KEY.trim(),
                    'Content-Type': 'application/json',
                },
                timeout: 10000,
            }
        );
    } catch (error) {
        const providerMsg = error.response?.data?.message || error.message;
        const status      = error.response?.status;
        console.error(`Brevo API error (${status || 'network'}):`, providerMsg);
        const err = new Error(providerMsg);
        err.statusCode = status === 401 ? 500 : 500;
        throw err;
    }
};

// 2. Resend HTTPS API (alternative — works over port 443)
const sendViaResend = async ({ to, subject, html, text }) => {
    const from = process.env.EMAIL_FROM || 'FITAPP <onboarding@resend.dev>';
    await axios.post(
        'https://api.resend.com/emails',
        {
            from,
            to: [to],
            subject,
            html,
            text,
        },
        {
            headers: {
                Authorization:  `Bearer ${process.env.RESEND_API_KEY}`,
                'Content-Type': 'application/json',
            },
            timeout: 10000,
        }
    );
};

const sendOtpEmail = async ({ to, otp, purpose }) => {
    const { subject, html, text } = buildOtpContent({ otp, purpose });

    // Prefer HTTPS APIs (Render Free Tier blocks outbound SMTP ports 25, 465, 587)
    if (process.env.BREVO_API_KEY) {
        await sendViaBrevo({ to, subject, html, text });
        return { delivered: true, provider: 'brevo', devFallback: false };
    }

    if (process.env.RESEND_API_KEY) {
        await sendViaResend({ to, subject, html, text });
        return { delivered: true, provider: 'resend', devFallback: false };
    }

    const smtpConfig = getSmtpConfig();
    if (smtpConfig) {
        const transporter = getTransporter(smtpConfig);
        await transporter.sendMail({
            from: smtpConfig.from,
            to,
            subject,
            text,
            html,
        });
        return { delivered: true, provider: 'smtp', devFallback: false };
    }

    if (process.env.NODE_ENV !== 'production') {
        console.log(`\n[DEV EMAIL] To: ${to} | Purpose: ${purpose} | OTP: ${otp}\n`);
        return { delivered: false, provider: 'console', devFallback: true };
    }

    const err = new Error('Email service is not configured. Please set BREVO_API_KEY (recommended on Render) or SMTP credentials.');
    err.statusCode = 503;
    throw err;
};

module.exports = { sendOtpEmail };
