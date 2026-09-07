const db = require('../config/db');

async function recordUsage({
  convention_id,
  user_id,
  user_role,
  location
}) {
  const [result] = await db.query(
    `INSERT INTO convention_usage
      (convention_id, user_id, user_role, location, accessed_at)
     VALUES (?, ?, ?, ?, NOW())`,
    [
      convention_id,
      user_id,
      user_role,
      location || 'other'
    ]
  );

  return result.insertId;
}

async function getUsageByDomain() {
  const [rows] = await db.query(
    `SELECT
       COALESCE(d.name, 'Unknown') AS label,
       COUNT(cu.id) AS count
     FROM convention_usage cu
     INNER JOIN conventions c
       ON c.id = cu.convention_id
     LEFT JOIN domains d
       ON d.id = c.domain_id
     GROUP BY d.id, d.name
     ORDER BY count DESC, label ASC`
  );

  return rows;
}

async function getUsageByRole() {
  const [rows] = await db.query(
    `SELECT
       user_role AS label,
       COUNT(*) AS count
     FROM convention_usage
     GROUP BY user_role
     ORDER BY count DESC, label ASC`
  );

  return rows;
}

async function getUsageByCity() {
  const [rows] = await db.query(
    `SELECT
       CASE
         WHEN LOWER(location) = 'sfax' THEN 'Sfax'
         ELSE 'Other'
       END AS label,
       COUNT(*) AS count
     FROM convention_usage
     GROUP BY
       CASE
         WHEN LOWER(location) = 'sfax' THEN 'Sfax'
         ELSE 'Other'
       END
     ORDER BY label ASC`
  );

  return rows;
}

module.exports = {
  recordUsage,
  getUsageByDomain,
  getUsageByRole,
  getUsageByCity
};