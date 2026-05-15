const express = require('express');
const router  = express.Router();
const { getTopArticles, getSearchTrends } = require('../controllers/misc.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
router.get('/top-articles', authenticate, getTopArticles);
router.get('/search-trends', authenticate, authorize('admin'), getSearchTrends);
module.exports = router;
