const express = require('express');
const { rateLimit } = require('express-rate-limit');

const router = express.Router();

const {
  register,
  login,
  getCurrentUser,
  logout
} = require('../controllers/authController');

const requireAuth = require('../middleware/auth');
const requireAdmin = require('../middleware/requireAdmin');

const {
  registerValidation,
  loginValidation
} = require('../middleware/validate');

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: 'Too many login attempts. Please try again later.'
  }
});

router.post(
  '/login',
  loginRateLimiter,
  loginValidation,
  login
);

router.get(
  '/me',
  requireAuth,
  (req, res) => {
    return res.json({
      success: true,
      data: {
        id: req.session.userId,
        name: req.session.name,
        role: req.session.role
      },
      error: null
    });
  }
);

router.post(
  '/logout',
  requireAuth,
  logout
);

router.post(
  '/register',
  requireAuth,
  requireAdmin,
  registerValidation,
  register
);

module.exports = router;