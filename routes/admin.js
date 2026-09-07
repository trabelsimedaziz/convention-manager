const express = require('express');

const router = express.Router();

const requireAuth = require('../middleware/auth');
const requireAdmin = require('../middleware/requireAdmin');
const adminController = require('../controllers/adminController');

const {
  conventionValidation,
  domainValidation
} = require('../middleware/validate');

router.use(requireAuth, requireAdmin);

// Convention routes
router.get(
  '/conventions',
  adminController.getConventions
);

router.get(
  '/conventions/stats',
  adminController.getStats
);

router.get(
  '/conventions/by-date',
  adminController.getCountByDate
);

router.get(
  '/conventions/:id',
  adminController.getConvention
);

router.post(
  '/conventions',
  conventionValidation,
  adminController.createConvention
);

router.put(
  '/conventions/:id',
  conventionValidation,
  adminController.updateConvention
);

router.delete(
  '/conventions/:id',
  adminController.deleteConvention
);

// Domain routes
router.get(
  '/domains',
  adminController.getDomains
);

router.post(
  '/domains',
  domainValidation,
  adminController.createDomain
);

router.put(
  '/domains/:id',
  domainValidation,
  adminController.updateDomain
);

router.delete(
  '/domains/:id',
  adminController.deleteDomain
);

module.exports = router;