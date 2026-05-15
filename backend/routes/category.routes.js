const express = require('express');
const router  = express.Router();
const { getCategories, createCategory, updateCategory, deleteCategory } = require('../controllers/misc.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
router.get('/',      getCategories);
router.post('/',     authenticate, authorize('admin'), createCategory);
router.put('/:id',   authenticate, authorize('admin'), updateCategory);
router.delete('/:id',authenticate, authorize('admin'), deleteCategory);
module.exports = router;
