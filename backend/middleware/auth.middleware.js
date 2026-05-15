const jwt    = require('jsonwebtoken');
const { User, Role } = require('../models');

// ── Verify JWT token ──────────────────────────────────────────────────────
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findByPk(decoded.id, {
      include: [{ model: Role, as: 'role' }],
    });

    if (!user)          return res.status(401).json({ success: false, message: 'User not found.' });
    if (!user.is_active) return res.status(403).json({ success: false, message: 'Account is deactivated.' });

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError')
      return res.status(401).json({ success: false, message: 'Token expired.' });
    if (err.name === 'JsonWebTokenError')
      return res.status(401).json({ success: false, message: 'Invalid token.' });
    next(err);
  }
};

// ── Role-based access control ─────────────────────────────────────────────
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: 'Not authenticated.' });
  const userRole = req.user.role?.name;
  if (!roles.includes(userRole)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role(s): ${roles.join(', ')}. Your role: ${userRole}`,
    });
  }
  next();
};

// ── Optional auth (attaches user if token present, continues if not) ──────
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token   = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user    = await User.findByPk(decoded.id, { include: [{ model: Role, as: 'role' }] });
      if (user && user.is_active) req.user = user;
    }
  } catch (_) { /* silent */ }
  next();
};

// ── Self or admin (user can access own resources; admins access all) ───────
const selfOrAdmin = (paramKey = 'id') => (req, res, next) => {
  const isAdmin = req.user?.role?.name === 'admin';
  const isSelf  = req.user?.id === req.params[paramKey];
  if (!isAdmin && !isSelf) {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }
  next();
};

module.exports = { authenticate, authorize, optionalAuth, selfOrAdmin };
