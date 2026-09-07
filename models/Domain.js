const db = require('../config/db');

function normalizeDomainName(name) {
  return String(name)
    .trim()
    .replace(/\s+/g, ' ');
}

function validateDomainId(id) {
  const domainId = Number.parseInt(id, 10);

  if (!Number.isInteger(domainId) || domainId < 1) {
    return null;
  }

  return domainId;
}

async function getAllDomains() {
  const [rows] = await db.execute(`
    SELECT
      id,
      name
    FROM domains
    ORDER BY name ASC
  `);

  return rows;
}

async function findDomainByName(name, excludeId = null) {
  const normalizedName = normalizeDomainName(name);
  const conditions = ['LOWER(name) = LOWER(?)'];
  const params = [normalizedName];

  if (excludeId !== null) {
    const domainId = validateDomainId(excludeId);

    if (domainId !== null) {
      conditions.push('id <> ?');
      params.push(domainId);
    }
  }

  const [rows] = await db.execute(
    `
      SELECT
        id,
        name
      FROM domains
      WHERE ${conditions.join(' AND ')}
      LIMIT 1
    `,
    params
  );

  return rows[0] || null;
}

async function findDomainById(id) {
  const domainId = validateDomainId(id);

  if (domainId === null) {
    return null;
  }

  const [rows] = await db.execute(
    `
      SELECT
        id,
        name
      FROM domains
      WHERE id = ?
      LIMIT 1
    `,
    [domainId]
  );

  return rows[0] || null;
}

async function createDomain(name) {
  const normalizedName = normalizeDomainName(name);

  if (!normalizedName) {
    const error = new Error('Domain name is required');
    error.code = 'DOMAIN_REQUIRED';
    throw error;
  }

  const existingDomain = await findDomainByName(normalizedName);

  if (existingDomain) {
    const error = new Error('Domain already exists');
    error.code = 'DOMAIN_EXISTS';
    throw error;
  }

  const [result] = await db.execute(
    `
      INSERT INTO domains (name)
      VALUES (?)
    `,
    [normalizedName]
  );

  return {
    id: result.insertId,
    name: normalizedName
  };
}

async function updateDomain(id, name) {
  const domainId = validateDomainId(id);
  const normalizedName = normalizeDomainName(name);

  if (domainId === null) {
    const error = new Error('Invalid domain ID');
    error.code = 'INVALID_DOMAIN_ID';
    throw error;
  }

  if (!normalizedName) {
    const error = new Error('Domain name is required');
    error.code = 'DOMAIN_REQUIRED';
    throw error;
  }

  const existingDomain = await findDomainById(domainId);

  if (!existingDomain) {
    const error = new Error('Domain not found');
    error.code = 'DOMAIN_NOT_FOUND';
    throw error;
  }

  const duplicateDomain = await findDomainByName(
    normalizedName,
    domainId
  );

  if (duplicateDomain) {
    const error = new Error('Domain already exists');
    error.code = 'DOMAIN_EXISTS';
    throw error;
  }

  await db.execute(
    `
      UPDATE domains
      SET name = ?
      WHERE id = ?
    `,
    [
      normalizedName,
      domainId
    ]
  );

  return {
    id: domainId,
    name: normalizedName
  };
}

async function deleteDomain(id) {
  const domainId = validateDomainId(id);

  if (domainId === null) {
    const error = new Error('Invalid domain ID');
    error.code = 'INVALID_DOMAIN_ID';
    throw error;
  }

  const existingDomain = await findDomainById(domainId);

  if (!existingDomain) {
    const error = new Error('Domain not found');
    error.code = 'DOMAIN_NOT_FOUND';
    throw error;
  }

  const [usageRows] = await db.execute(
    `
      SELECT COUNT(*) AS total
      FROM conventions
      WHERE domain_id = ?
    `,
    [domainId]
  );

  const conventionCount = Number(usageRows[0].total);

  if (conventionCount > 0) {
    const error = new Error(
      'This domain cannot be deleted because conventions use it'
    );

    error.code = 'DOMAIN_IN_USE';
    throw error;
  }

  await db.execute(
    `
      DELETE FROM domains
      WHERE id = ?
    `,
    [domainId]
  );

  return true;
}

module.exports = {
  getAllDomains,
  findDomainByName,
  findDomainById,
  createDomain,
  updateDomain,
  deleteDomain
};