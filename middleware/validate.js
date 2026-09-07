const { body, validationResult } = require('express-validator');

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      data: null,
      error: errors.array().map((item) => item.msg).join(', ')
    });
  }

  next();
}

const registerValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 100 })
    .withMessage('Name must not exceed 100 characters'),

  body('email')
    .trim()
    .isEmail()
    .withMessage('A valid email is required')
    .normalizeEmail(),

  body('password')
    .isString()
    .isLength({ min: 8 })
    .withMessage('Password must contain at least 8 characters'),

  handleValidationErrors
];

const loginValidation = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('A valid email is required')
    .normalizeEmail(),

  body('password')
    .isString()
    .notEmpty()
    .withMessage('Password is required'),

  handleValidationErrors
];

const TUNISIAN_CITIES = new Set([
  'Ariana',
  'Béja',
  'Ben Arous',
  'Bizerte',
  'Gabès',
  'Gafsa',
  'Jendouba',
  'Kairouan',
  'Kasserine',
  'Kebili',
  'Kef',
  'Mahdia',
  'Manouba',
  'Medenine',
  'Monastir',
  'Nabeul',
  'Sfax',
  'Sidi Bouzid',
  'Siliana',
  'Sousse',
  'Tataouine',
  'Tozeur',
  'Tunis',
  'Zaghouan'
]);

function validateCities(cities) {
  return Array.isArray(cities)
    && cities.length >= 1
    && cities.length <= 24
    && new Set(cities).size === cities.length
    && cities.every((city) => TUNISIAN_CITIES.has(city));
}

const conventionValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 200 })
    .withMessage('Title must not exceed 200 characters'),

  body('partner_type')
    .isIn(['company', 'university'])
    .withMessage('partner_type must be company or university'),

  body('partner_name')
    .trim()
    .notEmpty()
    .withMessage('Partner name is required')
    .isLength({ max: 200 })
    .withMessage('Partner name must not exceed 200 characters'),

  body('domain_id')
    .isInt({ min: 1 })
    .withMessage('domain_id must be a positive integer'),

  body('cities')
    .custom((cities) => validateCities(cities))
    .withMessage(
      `Select 1-24 unique cities, each a valid Tunisian city`
    ),

  body('partner_goal')
    .isIn(['profit', 'association'])
    .withMessage('partner_goal must be profit or association'),

  body('start_date')
    .isISO8601()
    .withMessage('start_date must be a valid date'),

  body('end_date')
    .isISO8601()
    .withMessage('end_date must be a valid date'),

  body('observation')
    .optional({ nullable: true })
    .isString()
    .withMessage('Observation must be text'),

  handleValidationErrors
];

const domainValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Domain name is required')
    .isLength({ max: 100 })
    .withMessage('Domain name must not exceed 100 characters'),

  handleValidationErrors
];

module.exports = {
  registerValidation,
  loginValidation,
  conventionValidation,
  domainValidation,
  validateCities,
  TUNISIAN_CITIES
};