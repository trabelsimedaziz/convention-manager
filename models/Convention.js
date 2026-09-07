const db = require('../config/db');

const STATUS_SELECT = `
  CASE
    WHEN c.is_archived = 1 THEN 'expired'
    WHEN c.end_date < CURDATE() THEN 'expired'
    WHEN CURDATE() < c.start_date THEN 'upcoming'
    ELSE 'active'
  END AS status
`;

function normalizePagination(page = 1, limit = 10) {
  const parsedPage = Number.parseInt(page, 10);
  const parsedLimit = Number.parseInt(limit, 10);

  const safePage =
    Number.isInteger(parsedPage) && parsedPage > 0
      ? parsedPage
      : 1;

  const safeLimit =
    Number.isInteger(parsedLimit) &&
    parsedLimit > 0 &&
    parsedLimit <= 100
      ? parsedLimit
      : 10;

  return {
    page: safePage,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit
  };
}

async function attachCities(conventions) {
  if (!conventions.length) {
    return conventions;
  }

  const ids = conventions.map((row) => row.id);
  const placeholders = ids.map(() => '?').join(', ');

  const [cityRows] = await db.execute(
    `
      SELECT convention_id, city
      FROM convention_cities
      WHERE convention_id IN (${placeholders})
      ORDER BY city ASC
    `,
    ids
  );

  const citiesByConvention = new Map();

  cityRows.forEach((row) => {
    if (!citiesByConvention.has(row.convention_id)) {
      citiesByConvention.set(row.convention_id, []);
    }

    citiesByConvention.get(row.convention_id).push(row.city);
  });

  return conventions.map((convention) => ({
    ...convention,
    cities: citiesByConvention.get(convention.id) || []
  }));
}

async function getAllConventions({
  search = '',
  domain = '',
  partner_type = '',
  city = '',
  partner_goal = '',
  page = 1,
  limit = 10,
  includeArchived = false
} = {}) {
  const conditions = [];
  const params = [];
  let joinCityFilter = '';

  if (!includeArchived) {
    conditions.push('c.is_archived = 0');
  }

  const normalizedSearch = String(search).trim();

  if (normalizedSearch) {
    const searchValue = `%${normalizedSearch}%`;

    conditions.push(`
      (
        c.title LIKE ?
        OR c.partner_name LIKE ?
        OR d.name LIKE ?
      )
    `);

    params.push(
      searchValue,
      searchValue,
      searchValue
    );
  }

  const normalizedDomain = String(domain).trim();

  if (normalizedDomain) {
    const domainId = Number.parseInt(normalizedDomain, 10);

    if (Number.isInteger(domainId) && domainId > 0) {
      conditions.push('c.domain_id = ?');
      params.push(domainId);
    }
  }

  const normalizedPartnerType = String(partner_type).trim();

  if (normalizedPartnerType) {
    conditions.push('c.partner_type = ?');
    params.push(normalizedPartnerType);
  }

  const normalizedCity = String(city).trim();

  if (normalizedCity) {
    joinCityFilter = `
      INNER JOIN convention_cities cf
        ON cf.convention_id = c.id
        AND cf.city = ?
    `;
    params.unshift(normalizedCity);
  }

  const normalizedPartnerGoal = String(partner_goal).trim();

  if (normalizedPartnerGoal) {
    conditions.push('c.partner_goal = ?');
    params.push(normalizedPartnerGoal);
  }

  const whereClause = conditions.length > 0
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  const pagination = normalizePagination(page, limit);

  const cityParamsCount = normalizedCity ? 1 : 0;
  const baseParams = params.slice(cityParamsCount);
  const rowsParams = normalizedCity
    ? [normalizedCity, ...baseParams]
    : baseParams;

  const rowsQuery = `
    SELECT DISTINCT
      c.*,
      d.name AS domain_name,
      ${STATUS_SELECT}
    FROM conventions c
    LEFT JOIN domains d
      ON c.domain_id = d.id
    ${joinCityFilter}
    ${whereClause}
    ORDER BY c.end_date ASC, c.title ASC
    LIMIT ${pagination.limit}
    OFFSET ${pagination.offset}
  `;

  const [rows] = await db.execute(rowsQuery, rowsParams);

  const countQuery = `
    SELECT COUNT(DISTINCT c.id) AS total
    FROM conventions c
    LEFT JOIN domains d
      ON c.domain_id = d.id
    ${joinCityFilter}
    ${whereClause}
  `;

  const [countRows] = await db.execute(countQuery, rowsParams);

  const rowsWithCities = await attachCities(rows);

  return {
    rows: rowsWithCities,
    total: Number(countRows[0].total),
    page: pagination.page,
    limit: pagination.limit
  };
}

async function getConventionById(id, includeArchived = true) {
  const conventionId = Number.parseInt(id, 10);

  if (!Number.isInteger(conventionId) || conventionId < 1) {
    return null;
  }

  const conditions = ['c.id = ?'];
  const params = [conventionId];

  if (!includeArchived) {
    conditions.push('c.is_archived = 0');
  }

  const [rows] = await db.execute(
    `
      SELECT
        c.*,
        d.name AS domain_name,
        ${STATUS_SELECT}
      FROM conventions c
      LEFT JOIN domains d
        ON c.domain_id = d.id
      WHERE ${conditions.join(' AND ')}
      LIMIT 1
    `,
    params
  );

  if (!rows[0]) {
    return null;
  }

  const [withCities] = await attachCities(rows);

  return withCities;
}

async function replaceConventionCities(connection, conventionId, cities) {
  await connection.execute(
    'DELETE FROM convention_cities WHERE convention_id = ?',
    [conventionId]
  );

  if (!cities.length) {
    return;
  }

  const values = cities.map(() => '(?, ?)').join(', ');
  const params = cities.flatMap((city) => [conventionId, city]);

  await connection.execute(
    `INSERT INTO convention_cities (convention_id, city) VALUES ${values}`,
    params
  );
}

async function createConvention(data) {
  const {
    title,
    partner_type,
    partner_name,
    domain_id,
    cities,
    partner_goal,
    start_date,
    end_date,
    observation,
    created_by
  } = data;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `
        INSERT INTO conventions
          (
            title,
            partner_type,
            partner_name,
            domain_id,
            city,
            partner_goal,
            start_date,
            end_date,
            observation,
            created_by
          )
        VALUES
          (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        title,
        partner_type,
        partner_name,
        domain_id,
        cities[0] || null,
        partner_goal,
        start_date,
        end_date,
        observation || null,
        created_by
      ]
    );

    const conventionId = result.insertId;

    await replaceConventionCities(connection, conventionId, cities);

    await connection.commit();

    return conventionId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function updateConvention(id, data) {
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
  } = data;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `
        UPDATE conventions
        SET
          title = ?,
          partner_type = ?,
          partner_name = ?,
          domain_id = ?,
          city = ?,
          partner_goal = ?,
          start_date = ?,
          end_date = ?,
          observation = ?,
          updated_at = NOW()
        WHERE id = ?
          AND is_archived = 0
      `,
      [
        title,
        partner_type,
        partner_name,
        domain_id,
        cities[0] || null,
        partner_goal,
        start_date,
        end_date,
        observation || null,
        id
      ]
    );

    if (result.affectedRows > 0) {
      await replaceConventionCities(connection, id, cities);
    }

    await connection.commit();

    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function archiveConvention(id) {
  const [result] = await db.execute(
    `
      UPDATE conventions
      SET
        is_archived = 1,
        updated_at = NOW()
      WHERE id = ?
        AND is_archived = 0
    `,
    [id]
  );

  return result.affectedRows > 0;
}

async function getStats() {
  const [rows] = await db.execute(`
    SELECT
      COUNT(*) AS total,

      COALESCE(
        SUM(
          CASE
            WHEN is_archived = 0
              AND CURDATE() BETWEEN start_date AND end_date
            THEN 1
            ELSE 0
          END
        ),
        0
      ) AS active,

      COALESCE(
        SUM(
          CASE
            WHEN is_archived = 1
              OR end_date < CURDATE()
            THEN 1
            ELSE 0
          END
        ),
        0
      ) AS expired,

      COALESCE(
        SUM(
          CASE
            WHEN is_archived = 0
              AND end_date > CURDATE()
              AND end_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
            THEN 1
            ELSE 0
          END
        ),
        0
      ) AS expiringSoon

    FROM conventions
  `);

  return {
    total: Number(rows[0].total),
    active: Number(rows[0].active),
    expired: Number(rows[0].expired),
    expiringSoon: Number(rows[0].expiringSoon)
  };
}

async function suggestConventions(query) {
  const normalizedQuery = String(query || '').trim();

  if (!normalizedQuery) {
    return [];
  }

  const searchValue = `%${normalizedQuery}%`;

  const [rows] = await db.execute(
    `
      SELECT
        c.id,
        c.title,
        c.partner_name,
        d.name AS domain_name
      FROM conventions c
      LEFT JOIN domains d
        ON c.domain_id = d.id
      WHERE c.is_archived = 0
        AND (
          c.title LIKE ?
          OR c.partner_name LIKE ?
          OR d.name LIKE ?
        )
      ORDER BY c.title ASC
      LIMIT 8
    `,
    [
      searchValue,
      searchValue,
      searchValue
    ]
  );

  return rows;
}

async function getCountByDate() {
  const [rows] = await db.execute(`
    SELECT
      DATE_FORMAT(start_date, '%Y-%m-%d') AS date,
      COUNT(*) AS count
    FROM conventions
    WHERE is_archived = 0
    GROUP BY start_date
    ORDER BY start_date ASC
  `);

  return rows;
}

module.exports = {
  getAllConventions,
  getConventionById,
  suggestConventions,
  createConvention,
  updateConvention,
  archiveConvention,
  getStats,
  getCountByDate
};