const express = require('express');
const router  = express.Router();
const { Tag } = require('../models');
const { authenticate, authorize } = require('../middleware/auth.middleware');
router.get('/', async (req, res, next) => {
  try {
    const tags = await Tag.findAll({ order: [['usage_count','DESC']], limit: 100 });
    res.json({ success: true, data: { tags } });
  } catch(e){ next(e); }
});
router.delete('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const tag = await Tag.findByPk(req.params.id);
    if (!tag) return res.status(404).json({ success: false, message: 'Tag not found.' });
    await tag.destroy();
    res.json({ success: true, message: 'Tag deleted.' });
  } catch(e){ next(e); }
});
module.exports = router;
