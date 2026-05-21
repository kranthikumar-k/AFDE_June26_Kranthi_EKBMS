const router = require('express').Router();
const ctrl   = require('../controllers/analytics.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { execSync } = require('child_process');
const path = require('path');

router.get('/status', protect, authorize('Admin'), ctrl.etlStatus);

router.post('/run', protect, authorize('Admin'), (req, res) => {
  try {
    const root = path.join(__dirname, '../../');
    execSync('python etl/jobs/run_etl.py', { cwd: root, timeout: 120000 });
    res.json({ success: true, message: 'ETL pipeline completed successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: 'ETL run failed: ' + err.message });
  }
});

module.exports = router;
