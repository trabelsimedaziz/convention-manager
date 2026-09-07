const express = require('express');

const analyticsController = require('../controllers/analyticsController');
const requireAuth = require('../middleware/auth');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/usage/by-domain', analyticsController.getUsageByDomain);
router.get('/usage/by-role', analyticsController.getUsageByRole);
router.get('/usage/by-city', analyticsController.getUsageByCity);

module.exports = router;