const nodemailer = require('nodemailer');
const logger     = require('../utils/logger');

const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST || 'smtp.gmail.com',
  port:   parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const from = process.env.EMAIL_FROM || 'noreply@ekbms.com';
const CLIENT = process.env.CLIENT_URL || 'http://localhost:3000';

exports.sendWelcomeEmail = async (email, name, verifyToken) => {
  await transporter.sendMail({
    from, to: email,
    subject: 'Welcome to EKBMS — Verify your email',
    html: `
      <h2>Welcome, ${name}!</h2>
      <p>Your account has been created on the Enterprise Knowledge Base System.</p>
      <p><a href="${CLIENT}/verify-email?token=${verifyToken}" style="background:#2E75B6;color:#fff;padding:10px 20px;text-decoration:none;border-radius:4px;">Verify Email</a></p>
      <p>If you did not create this account, please ignore this email.</p>
    `,
  });
};

exports.sendPasswordResetEmail = async (email, name, token) => {
  await transporter.sendMail({
    from, to: email,
    subject: 'EKBMS — Password Reset Request',
    html: `
      <h2>Hi ${name},</h2>
      <p>You requested a password reset. Click the button below. This link expires in 1 hour.</p>
      <p><a href="${CLIENT}/reset-password?token=${token}" style="background:#E8700A;color:#fff;padding:10px 20px;text-decoration:none;border-radius:4px;">Reset Password</a></p>
      <p>If you did not request this, ignore this email.</p>
    `,
  });
};

exports.sendApprovalNotification = async (email, name, articleTitle, action, comments) => {
  const subject = action === 'approved' ? `Your article was approved: ${articleTitle}` : `Revision requested: ${articleTitle}`;
  await transporter.sendMail({
    from, to: email,
    subject,
    html: `<h2>Hi ${name},</h2><p>Your article <b>"${articleTitle}"</b> has been <b>${action}</b>.</p>${comments ? `<p>Reviewer comments: ${comments}</p>` : ''}<p><a href="${CLIENT}/articles">View Articles</a></p>`,
  });
};
