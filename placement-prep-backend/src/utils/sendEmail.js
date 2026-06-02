const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendEmail = async ({ to, subject, html }) => {
  console.log(`\n=== [MOCK EMAIL] ===\nTo: ${to}\nSubject: ${subject}\nContent: \n${html}\n====================\n`);
  // Mocked for local development so it doesn't crash when env variables are missing
};

const sendVerificationEmail = async (email, token) => {
  const url = `${process.env.CLIENT_URL}/verify-email?token=${token}`;
  await sendEmail({
    to: email,
    subject: 'Verify your Placement Prep account',
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;">
        <h2>Welcome to Placement Prep!</h2>
        <p>Please verify your college email by clicking the button below:</p>
        <a href="${url}" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;border-radius:6px;text-decoration:none;">Verify Email</a>
        <p style="color:#888;font-size:13px;margin-top:20px;">This link expires in 24 hours.</p>
      </div>
    `,
  });
};

const sendPasswordResetEmail = async (email, token) => {
  const url = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
  await sendEmail({
    to: email,
    subject: 'Reset your Placement Prep password',
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;">
        <h2>Password Reset</h2>
        <p>Click below to reset your password. This link expires in 1 hour.</p>
        <a href="${url}" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;border-radius:6px;text-decoration:none;">Reset Password</a>
        <p style="color:#888;font-size:13px;margin-top:20px;">If you didn't request this, ignore this email.</p>
      </div>
    `,
  });
};

module.exports = { sendEmail, sendVerificationEmail, sendPasswordResetEmail };
