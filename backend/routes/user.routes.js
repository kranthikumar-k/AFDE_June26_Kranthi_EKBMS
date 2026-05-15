const express = require('express');
const router  = express.Router();
const { User, Role, Article } = require('../models');
const { authenticate, authorize, selfOrAdmin } = require('../middleware/auth.middleware');
const { uploadAvatar, handleUploadError } = require('../middleware/upload.middleware');

router.get('/', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { page=1, limit=20, role, is_active, search } = req.query;
    const where = {};
    if (is_active !== undefined) where.is_active = is_active === 'true';
    if (search) { const { Op } = require('sequelize'); where[Op.or] = [{ first_name:{ [Op.like]:`%${search}%` } },{ email:{ [Op.like]:`%${search}%` } }]; }
    const { rows: users, count } = await User.findAndCountAll({
      where, include: [{ model: Role, as: 'role' }],
      limit: parseInt(limit), offset: (parseInt(page)-1)*parseInt(limit),
      order: [['created_at','DESC']],
    });
    res.json({ success: true, data: { users, pagination: { total: count, page: parseInt(page), pages: Math.ceil(count/parseInt(limit)) } } });
  } catch(e){ next(e); }
});

router.get('/:id', authenticate, selfOrAdmin('id'), async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, { include: [{ model: Role, as: 'role' }] });
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, data: { user } });
  } catch(e){ next(e); }
});

router.put('/:id', authenticate, selfOrAdmin('id'), async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    const { first_name, last_name, department, designation, phone, bio } = req.body;
    await user.update({ first_name, last_name, department, designation, phone, bio });
    const updated = await User.findByPk(user.id, { include: [{ model: Role, as: 'role' }] });
    res.json({ success: true, data: { user: updated } });
  } catch(e){ next(e); }
});

router.patch('/:id/role', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    await user.update({ role_id: req.body.role_id });
    res.json({ success: true, message: 'Role updated.' });
  } catch(e){ next(e); }
});

router.patch('/:id/status', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    await user.update({ is_active: req.body.is_active });
    res.json({ success: true, message: `User ${req.body.is_active ? 'activated' : 'deactivated'}.` });
  } catch(e){ next(e); }
});

router.post('/:id/avatar', authenticate, selfOrAdmin('id'), uploadAvatar.single('avatar'), handleUploadError, async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    const user = await User.findByPk(req.params.id);
    await user.update({ avatar: `/uploads/avatars/${req.file.filename}` });
    res.json({ success: true, data: { avatar: user.avatar } });
  } catch(e){ next(e); }
});

module.exports = router;
