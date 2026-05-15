const express = require('express');
const path    = require('path');
const fs      = require('fs');
const router  = express.Router();
const { Attachment } = require('../models');
const { authenticate } = require('../middleware/auth.middleware');
const { upload, handleUploadError } = require('../middleware/upload.middleware');

router.post('/', authenticate, upload.array('files', 10), handleUploadError, async (req, res, next) => {
  try {
    if (!req.files?.length) return res.status(400).json({ success: false, message: 'No files uploaded.' });
    const attachments = await Promise.all(req.files.map(file =>
      Attachment.create({
        article_id:    req.body.article_id || null,
        file_name:     file.filename,
        original_name: file.originalname,
        file_path:     file.path,
        file_size:     file.size,
        mime_type:     file.mimetype,
        file_type:     file.originalname.split('.').pop().toLowerCase(),
        uploaded_by:   req.user.id,
      })
    ));
    res.status(201).json({ success: true, data: { attachments } });
  } catch(e){ next(e); }
});

router.get('/:id/download', authenticate, async (req, res, next) => {
  try {
    const attachment = await Attachment.findByPk(req.params.id);
    if (!attachment) return res.status(404).json({ success: false, message: 'File not found.' });
    if (!fs.existsSync(attachment.file_path))
      return res.status(404).json({ success: false, message: 'File not found on disk.' });
    await attachment.increment('download_count');
    res.download(attachment.file_path, attachment.original_name);
  } catch(e){ next(e); }
});

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const attachment = await Attachment.findByPk(req.params.id);
    if (!attachment) return res.status(404).json({ success: false, message: 'File not found.' });
    if (fs.existsSync(attachment.file_path)) fs.unlinkSync(attachment.file_path);
    await attachment.destroy();
    res.json({ success: true, message: 'File deleted.' });
  } catch(e){ next(e); }
});

module.exports = router;
