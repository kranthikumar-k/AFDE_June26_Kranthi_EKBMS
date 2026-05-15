const jwt     = require('jsonwebtoken');
const crypto  = require('crypto');
const { User, Role } = require('../models');
const { validationResult } = require('express-validator');
const emailService = require('../services/email.service');
const logger   = require('../utils/logger');

// ── Helper: generate tokens ───────────────────────────────────────────────
const generateTokens = (userId) => {
  const accessToken = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
  const refreshToken = jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });
  return { accessToken, refreshToken };
};

// ── POST /api/auth/register ───────────────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, errors: errors.array() });

    const { first_name, last_name, email, password, department, designation } = req.body;

    const existing = await User.scope('withPassword').findOne({ where: { email } });
    if (existing)
      return res.status(409).json({ success: false, message: 'Email already registered.' });

    // Default role = employee (id:4)
    const employeeRole = await Role.findOne({ where: { name: 'employee' } });
    const verifyToken  = crypto.randomBytes(32).toString('hex');

    const user = await User.create({
      first_name, last_name, email, password,
      role_id:      employeeRole?.id || 4,
      department:   department || null,
      designation:  designation || null,
      verify_token: verifyToken,
    });

    // Send welcome/verify email (non-blocking)
    emailService.sendWelcomeEmail(user.email, user.first_name, verifyToken).catch(e => logger.warn('Email failed:', e.message));

    const { accessToken, refreshToken } = generateTokens(user.id);
    await user.update({ refresh_token: refreshToken });

    const userWithRole = await User.findByPk(user.id, { include: [{ model: Role, as: 'role' }] });

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: {
        user: userWithRole,
        accessToken,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/login ──────────────────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, errors: errors.array() });

    const { email, password } = req.body;

    const user = await User.scope('withPassword').findOne({
      where:   { email },
      include: [{ model: Role, as: 'role' }],
    });

    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    if (!user.is_active)
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact admin.' });

    await user.update({ last_login: new Date() });

    const { accessToken, refreshToken } = generateTokens(user.id);
    await user.update({ refresh_token: refreshToken });

    // Return user without sensitive fields
    const safeUser = await User.findByPk(user.id, { include: [{ model: Role, as: 'role' }] });

    res.json({
      success: true,
      message: 'Login successful.',
      data: { user: safeUser, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/refresh ────────────────────────────────────────────────
exports.refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken)
      return res.status(400).json({ success: false, message: 'Refresh token required.' });

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user    = await User.scope('withTokens').findByPk(decoded.id);

    if (!user || user.refresh_token !== refreshToken)
      return res.status(401).json({ success: false, message: 'Invalid refresh token.' });

    const { accessToken, refreshToken: newRefresh } = generateTokens(user.id);
    await user.update({ refresh_token: newRefresh });

    res.json({ success: true, data: { accessToken, refreshToken: newRefresh } });
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
    next(err);
  }
};

// ── POST /api/auth/logout ─────────────────────────────────────────────────
exports.logout = async (req, res, next) => {
  try {
    await req.user.update({ refresh_token: null });
    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/forgot-password ───────────────────────────────────────
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.scope('withTokens').findOne({ where: { email } });

    // Always respond 200 to prevent email enumeration
    if (!user) return res.json({ success: true, message: 'If the email exists, a reset link has been sent.' });

    const resetToken    = crypto.randomBytes(32).toString('hex');
    const resetTokenExp = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await user.update({ reset_token: resetToken, reset_token_exp: resetTokenExp });
    await emailService.sendPasswordResetEmail(user.email, user.first_name, resetToken);

    res.json({ success: true, message: 'If the email exists, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/reset-password ────────────────────────────────────────
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const user = await User.scope('withTokens').findOne({ where: { reset_token: token } });

    if (!user || !user.reset_token_exp || new Date() > user.reset_token_exp)
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });

    await user.update({ password, reset_token: null, reset_token_exp: null });
    res.json({ success: true, message: 'Password reset successful. Please login.' });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/auth/me ──────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  const user = await User.findByPk(req.user.id, { include: [{ model: Role, as: 'role' }] });
  res.json({ success: true, data: { user } });
};

// ── POST /api/auth/change-password ───────────────────────────────────────
exports.changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;
    const user = await User.scope('withPassword').findByPk(req.user.id);

    if (!(await user.comparePassword(current_password)))
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });

    await user.update({ password: new_password });
    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
};
