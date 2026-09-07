const express = require('express');
const userController = require('../controllers/userController');
const requireAuth = require('../middleware/auth');

const router = express.Router();

router.get('/suggest', userController.suggestConventions);
router.get('/', userController.getConventions);
router.get('/:id', requireAuth, userController.getConventionById);

module.exports = router;