const express = require('express');
const { body } = require('express-validator');
const router  = express.Router();
const ctrl    = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.post('/register', [
  body('first_name').trim().notEmpty().withMessage('First name is required'),
  body('last_name').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain uppercase, lowercase, and number'),
], ctrl.register);

router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], ctrl.login);

router.post('/refresh',         ctrl.refresh);
router.post('/logout',          authenticate, ctrl.logout);
router.post('/forgot-password', body('email').isEmail(), ctrl.forgotPassword);
router.post('/reset-password',  ctrl.resetPassword);
router.get('/me',               authenticate, ctrl.getMe);
router.post('/change-password', authenticate, ctrl.changePassword);

module.exports = router;
