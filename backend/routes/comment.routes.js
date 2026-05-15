const express = require('express');
const router  = express.Router();
const { Comment, User } = require('../models');
const { authenticate } = require('../middleware/auth.middleware');

router.post('/', authenticate, async (req, res, next) => {
  try {
    const { article_id, content, parent_id } = req.body;
    if (!content?.trim()) return res.status(400).json({ success: false, message: 'Content required.' });
    const comment = await Comment.create({ article_id, content: content.trim(), user_id: req.user.id, parent_id: parent_id || null });
    const full = await Comment.findByPk(comment.id, { include: [{ model: User, as: 'user', attributes: ['id','first_name','last_name','avatar'] }] });
    res.status(201).json({ success: true, data: { comment: full } });
  } catch(e){ next(e); }
});

router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found.' });
    if (comment.user_id !== req.user.id) return res.status(403).json({ success: false, message: 'Permission denied.' });
    await comment.update({ content: req.body.content, is_edited: true });
    res.json({ success: true, data: { comment } });
  } catch(e){ next(e); }
});

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found.' });
    const isAdmin = req.user.role?.name === 'admin';
    if (comment.user_id !== req.user.id && !isAdmin)
      return res.status(403).json({ success: false, message: 'Permission denied.' });
    await comment.destroy();
    res.json({ success: true, message: 'Comment deleted.' });
  } catch(e){ next(e); }
});

module.exports = router;
