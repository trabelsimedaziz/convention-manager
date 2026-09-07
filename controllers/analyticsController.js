const ConventionUsage = require('../models/ConventionUsage');

async function getUsageByDomain(req, res) {
  try {
    const rows = await ConventionUsage.getUsageByDomain();

    return res.json({
      success: true,
      data: {
        labels: rows.map((row) => row.label),
        data: rows.map((row) => Number(row.count))
      },
      error: null
    });
  } catch (error) {
    console.error('getUsageByDomain error:', error);

    return res.status(500).json({
      success: false,
      data: null,
      error: 'Internal server error'
    });
  }
}

async function getUsageByRole(req, res) {
  try {
    const rows = await ConventionUsage.getUsageByRole();

    return res.json({
      success: true,
      data: {
        labels: rows.map((row) => row.label),
        data: rows.map((row) => Number(row.count))
      },
      error: null
    });
  } catch (error) {
    console.error('getUsageByRole error:', error);

    return res.status(500).json({
      success: false,
      data: null,
      error: 'Internal server error'
    });
  }
}

async function getUsageByCity(req, res) {
  try {
    const rows = await ConventionUsage.getUsageByCity();

    return res.json({
      success: true,
      data: {
        labels: rows.map((row) => row.label),
        data: rows.map((row) => Number(row.count))
      },
      error: null
    });
  } catch (error) {
    console.error('getUsageByCity error:', error);

    return res.status(500).json({
      success: false,
      data: null,
      error: 'Internal server error'
    });
  }
}

module.exports = {
  getUsageByDomain,
  getUsageByRole,
  getUsageByCity
};