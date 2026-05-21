const router = require('express').Router();
const ctrl   = require('../controllers/analytics.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.get('/most-viewed',       ctrl.mostViewed);
router.get('/category-trends',   ctrl.categoryTrends);
router.get('/tag-analytics',     ctrl.tagAnalytics);
router.get('/search',            ctrl.searchArticles);
router.get('/dashboard',         authenticate, ctrl.dashboard);
router.get('/search-keywords',   authenticate, ctrl.searchKeywords);
router.get('/author-activity',   authenticate, ctrl.authorActivity);
router.get('/monthly-trend',     authenticate, ctrl.monthlyTrend);
router.get('/engagement-report', authenticate, ctrl.engagementReport);
router.get('/department-usage',  authenticate, ctrl.departmentUsage);
router.get('/etl-status',        authenticate, ctrl.etlStatus);

module.exports = router;