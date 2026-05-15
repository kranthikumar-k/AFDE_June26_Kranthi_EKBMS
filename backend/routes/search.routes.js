const express = require('express');
const router  = express.Router();
const { search, suggestions } = require('../controllers/misc.controller');
const { optionalAuth } = require('../middleware/auth.middleware');
router.get('/',           optionalAuth, search);
router.get('/suggestions',optionalAuth, suggestions);
module.exports = router;
