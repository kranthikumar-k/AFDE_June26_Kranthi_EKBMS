const express = require('express');
const router  = express.Router();
const { getPendingApprovals, reviewArticle } = require('../controllers/misc.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
router.get('/',         authenticate, authorize('admin','reviewer'), getPendingApprovals);
router.post('/:id/review', authenticate, authorize('admin','reviewer'), reviewArticle);
module.exports = router;
