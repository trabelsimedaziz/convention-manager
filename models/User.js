const db = require('../config/db');

async function findUserByEmail(email) {
  const normalizedEmail = String(email).trim().toLowerCase();

  const [rows] = await db.execute(
    `
      SELECT
        id,
        name,
        email,
        password_hash,
        role,
        created_at
      FROM users
      WHERE email = ?
      LIMIT 1
    `,
    [normalizedEmail]
  );

  return rows[0] || null;
}

async function findUserById(id) {
  const [rows] = await db.execute(
    `
      SELECT
        id,
        name,
        email,
        role,
        created_at
      FROM users
      WHERE id = ?
      LIMIT 1
    `,
    [id]
  );

  return rows[0] || null;
}

async function createUser({
  name,
  email,
  password_hash,
  role = 'user'
}) {
  const normalizedName = String(name).trim();
  const normalizedEmail = String(email).trim().toLowerCase();

  const [result] = await db.execute(
    `
      INSERT INTO users
        (name, email, password_hash, role)
      VALUES
        (?, ?, ?, ?)
    `,
    [
      normalizedName,
      normalizedEmail,
      password_hash,
      role
    ]
  );

  return result.insertId;
}

module.exports = {
  findUserByEmail,
  findUserById,
  createUser
};