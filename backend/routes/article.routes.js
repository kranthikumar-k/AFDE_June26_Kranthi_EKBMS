const express = require('express');
const { body } = require('express-validator');
const router  = express.Router();
const ctrl    = require('../controllers/article.controller');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth.middleware');

router.get('/',          optionalAuth, ctrl.getArticles);
router.get('/:id',       optionalAuth, ctrl.getArticle);
router.get('/:id/versions', authenticate, ctrl.getVersions);
router.post('/', authenticate, authorize('admin','author','hr','support'), [
  body('title').trim().isLength({ min: 5, max: 500 }).withMessage('Title must be 5-500 characters'),
  body('content').trim().isLength({ min: 20 }).withMessage('Content must be at least 20 characters'),
], ctrl.createArticle);
router.put('/:id',  authenticate, ctrl.updateArticle);
router.delete('/:id', authenticate, ctrl.deleteArticle);
router.patch('/:id/submit',  authenticate, ctrl.submitForReview);
module.exports = router;
