const Convention = require('../models/Convention');
const Contact = require('../models/Contact');
const ConventionUsage = require('../models/ConventionUsage');

function parsePositiveInteger(value, defaultValue) {
  const parsed = Number.parseInt(value, 10);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return defaultValue;
  }

  return parsed;
}

function getUsageRole(sessionRole) {
  return sessionRole === 'admin'
    ? 'admin'
    : 'student';
}

function getUsageLocation(req) {
  if (req.session && req.session.location) {
    return req.session.location === 'sfax'
      ? 'sfax'
      : 'other';
  }

  return 'other';
}

async function getConventions(req, res) {
  try {
    const search = typeof req.query.search === 'string'
      ? req.query.search.trim()
      : '';

    const domain = typeof req.query.domain === 'string'
      ? req.query.domain.trim()
      : '';

    const partnerType = typeof req.query.partner_type === 'string'
      ? req.query.partner_type.trim()
      : '';

    const city = typeof req.query.city === 'string'
      ? req.query.city.trim()
      : '';

    const partnerGoal = typeof req.query.partner_goal === 'string'
      ? req.query.partner_goal.trim()
      : '';

    const currentPage = parsePositiveInteger(
      req.query.page,
      1
    );

    const result = await Convention.getAllConventions({
      search,
      domain,
      partner_type: partnerType,
      city,
      partner_goal: partnerGoal,
      page: currentPage,
      limit: 10,
      includeArchived: false
    });

    const total = Number(result.total);
    const limit = Number(result.limit);

    return res.status(200).json({
      success: true,
      data: {
        conventions: result.rows,
        pagination: {
          page: Number(result.page),
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      },
      error: null
    });
  } catch (error) {
    console.error('getConventions error:', error);

    return res.status(500).json({
      success: false,
      data: null,
      error: 'Internal server error'
    });
  }
}

async function suggestConventions(req, res) {
  try {
    const query = typeof req.query.q === 'string'
      ? req.query.q.trim()
      : '';

    if (query.length < 2) {
      return res.status(200).json({
        success: true,
        data: [],
        error: null
      });
    }

    const suggestions = await Convention.suggestConventions(query);

    return res.status(200).json({
      success: true,
      data: suggestions,
      error: null
    });
  } catch (error) {
    console.error('suggestConventions error:', error);

    return res.status(500).json({
      success: false,
      data: null,
      error: 'Internal server error'
    });
  }
}

async function getConventionById(req, res) {
  try {
    const conventionId = Number.parseInt(
      req.params.id,
      10
    );

    if (!Number.isInteger(conventionId) || conventionId < 1) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Invalid convention ID'
      });
    }

    const convention = await Convention.getConventionById(
      conventionId,
      false
    );

    if (!convention) {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Convention not found'
      });
    }

    const contacts = await Contact.getContactsByConventionId(
      conventionId
    );

    const userRole = getUsageRole(
      req.session.role
    );

    const location = getUsageLocation(req);

    await ConventionUsage.recordUsage({
      convention_id: conventionId,
      user_id: req.session.userId,
      user_role: userRole,
      location
    });

    return res.status(200).json({
      success: true,
      data: {
        ...convention,
        contacts
      },
      error: null
    });
  } catch (error) {
    console.error('getConventionById error:', error);

    return res.status(500).json({
      success: false,
      data: null,
      error: 'Internal server error'
    });
  }
}

module.exports = {
  getConventions,
  suggestConventions,
  getConventionById
};