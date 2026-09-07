const Convention = require('../models/Convention');
const Domain = require('../models/Domain');
const { validateCities } = require('../middleware/validate');


function sendError(res, statusCode, message) {
  return res.status(statusCode).json({
    success: false,
    data: null,
    error: message
  });
}


function getDomainErrorResponse(res, error) {
  switch (error.code) {
    case 'DOMAIN_REQUIRED':
      return sendError(res, 400, 'Domain name is required');


    case 'DOMAIN_EXISTS':
      return sendError(res, 409, 'Domain already exists');


    case 'DOMAIN_NOT_FOUND':
      return sendError(res, 404, 'Domain not found');


    case 'INVALID_DOMAIN_ID':
      return sendError(res, 400, 'Invalid domain ID');


    case 'DOMAIN_IN_USE':
      return sendError(
        res,
        409,
        'This domain cannot be deleted because conventions use it'
      );


    default:
      console.error('Domain operation error:', error);
      return sendError(res, 500, 'Internal server error');
  }
}


async function getConventions(req, res) {
  try {
    const {
      search = '',
      domain = '',
      partner_type = '',
      city = '',
      partner_goal = '',
      page = '1'
    } = req.query;


    const result = await Convention.getAllConventions({
      search,
      domain,
      partner_type,
      city,
      partner_goal,
      page: Number(page) || 1,
      limit: 10,
      includeArchived: true
    });


    return res.status(200).json({
      success: true,
      data: result,
      error: null
    });
  } catch (error) {
    console.error('getConventions error:', error);


    return sendError(res, 500, 'Internal server error');
  }
}


async function getConvention(req, res) {
  try {
    const conventionId = Number.parseInt(req.params.id, 10);


    if (!Number.isInteger(conventionId) || conventionId < 1) {
      return sendError(res, 400, 'Invalid convention ID');
    }


    const convention = await Convention.getConventionById(
      conventionId,
      true
    );


    if (!convention) {
      return sendError(res, 404, 'Convention not found');
    }


    return res.status(200).json({
      success: true,
      data: convention,
      error: null
    });
  } catch (error) {
    console.error('getConvention error:', error);


    return sendError(res, 500, 'Internal server error');
  }
}


async function createConvention(req, res) {
  try {
    const {
      title,
      partner_type,
      partner_name,
      domain_id,
      cities,
      partner_goal,
      start_date,
      end_date,
      observation
    } = req.body;


    if (
      !title ||
      !partner_type ||
      !partner_name ||
      !domain_id ||
      !partner_goal ||
      !start_date ||
      !end_date
    ) {
      return sendError(res, 400, 'Missing required fields');
    }


    if (!validateCities(cities)) {
      return sendError(
        res,
        400,
        'Select at least one valid city (no duplicates)'
      );
    }


    if (new Date(end_date) < new Date(start_date)) {
      return sendError(
        res,
        400,
        'end_date must be after start_date'
      );
    }


    const id = await Convention.createConvention({
      title,
      partner_type,
      partner_name,
      domain_id,
      cities,
      partner_goal,
      start_date,
      end_date,
      observation,
      created_by: req.session.userId
    });


    return res.status(201).json({
      success: true,
      data: { id },
      error: null
    });
  } catch (error) {
    console.error('createConvention error:', error);


    return sendError(res, 500, 'Internal server error');
  }
}


async function updateConvention(req, res) {
  try {
    const conventionId = Number.parseInt(req.params.id, 10);


    if (!Number.isInteger(conventionId) || conventionId < 1) {
      return sendError(res, 400, 'Invalid convention ID');
    }


    const existing = await Convention.getConventionById(
      conventionId,
      true
    );


    if (!existing) {
      return sendError(res, 404, 'Convention not found');
    }


    const {
      title,
      partner_type,
      partner_name,
      domain_id,
      cities,
      partner_goal,
      start_date,
      end_date,
      observation
    } = req.body;


    if (
      !title ||
      !partner_type ||
      !partner_name ||
      !domain_id ||
      !partner_goal ||
      !start_date ||
      !end_date
    ) {
      return sendError(res, 400, 'Missing required fields');
    }


    if (!validateCities(cities)) {
      return sendError(
        res,
        400,
        'Select at least one valid city (no duplicates)'
      );
    }


    if (new Date(end_date) < new Date(start_date)) {
      return sendError(
        res,
        400,
        'end_date must be after start_date'
      );
    }


    const updated = await Convention.updateConvention(
      conventionId,
      {
        title,
        partner_type,
        partner_name,
        domain_id,
        cities,
        partner_goal,
        start_date,
        end_date,
        observation
      }
    );


    if (!updated) {
      return sendError(
        res,
        409,
        'Convention could not be updated'
      );
    }


    return res.status(200).json({
      success: true,
      data: { id: conventionId },
      error: null
    });
  } catch (error) {
    console.error('updateConvention error:', error);


    return sendError(res, 500, 'Internal server error');
  }
}


async function deleteConvention(req, res) {
  try {
    const conventionId = Number.parseInt(req.params.id, 10);


    if (!Number.isInteger(conventionId) || conventionId < 1) {
      return sendError(res, 400, 'Invalid convention ID');
    }


    const existing = await Convention.getConventionById(
      conventionId,
      true
    );


    if (!existing) {
      return sendError(res, 404, 'Convention not found');
    }


    const archived = await Convention.archiveConvention(
      conventionId
    );


    if (!archived) {
      return sendError(
        res,
        409,
        'Convention could not be archived'
      );
    }


    return res.status(200).json({
      success: true,
      data: {
        id: conventionId,
        archived: true
      },
      error: null
    });
  } catch (error) {
    console.error('deleteConvention error:', error);


    return sendError(res, 500, 'Internal server error');
  }
}


async function getStats(req, res) {
  try {
    const stats = await Convention.getStats();


    return res.status(200).json({
      success: true,
      data: stats,
      error: null
    });
  } catch (error) {
    console.error('getStats error:', error);


    return sendError(res, 500, 'Internal server error');
  }
}


async function getCountByDate(req, res) {
  try {
    const rows = await Convention.getCountByDate();


    return res.status(200).json({
      success: true,
      data: {
        labels: rows.map((row) => row.date),
        data: rows.map((row) => Number(row.count))
      },
      error: null
    });
  } catch (error) {
    console.error('getCountByDate error:', error);


    return sendError(res, 500, 'Internal server error');
  }
}


async function getDomains(req, res) {
  try {
    const domains = await Domain.getAllDomains();


    return res.status(200).json({
      success: true,
      data: domains,
      error: null
    });
  } catch (error) {
    console.error('getDomains error:', error);


    return sendError(res, 500, 'Internal server error');
  }
}


async function createDomain(req, res) {
  try {
    const { name } = req.body;


    const domain = await Domain.createDomain(name);


    return res.status(201).json({
      success: true,
      data: domain,
      error: null
    });
  } catch (error) {
    return getDomainErrorResponse(res, error);
  }
}


async function updateDomain(req, res) {
  try {
    const { name } = req.body;


    const domain = await Domain.updateDomain(
      req.params.id,
      name
    );


    return res.status(200).json({
      success: true,
      data: domain,
      error: null
    });
  } catch (error) {
    return getDomainErrorResponse(res, error);
  }
}


async function deleteDomain(req, res) {
  try {
    await Domain.deleteDomain(req.params.id);


    return res.status(200).json({
      success: true,
      data: {
        id: Number.parseInt(req.params.id, 10),
        deleted: true
      },
      error: null
    });
  } catch (error) {
    return getDomainErrorResponse(res, error);
  }
}


module.exports = {
  getConventions,
  getStats,
  getConvention,
  createConvention,
  updateConvention,
  deleteConvention,
  getDomains,
  createDomain,
  updateDomain,
  deleteDomain,
  getCountByDate
};