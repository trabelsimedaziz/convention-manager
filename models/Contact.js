const db = require('../config/db');

async function getContactsByConventionId(conventionId) {
  const [rows] = await db.query(
    `SELECT id, convention_id, full_name, role_title, email, phone
     FROM contacts
     WHERE convention_id = ?
     ORDER BY full_name ASC`,
    [conventionId]
  );

  return rows;
}

async function getContactById(id) {
  const [rows] = await db.query(
    `SELECT id, convention_id, full_name, role_title, email, phone
     FROM contacts
     WHERE id = ?`,
    [id]
  );

  return rows[0] || null;
}

async function createContact({
  convention_id,
  full_name,
  role_title,
  email,
  phone
}) {
  const [result] = await db.query(
    `INSERT INTO contacts
      (convention_id, full_name, role_title, email, phone)
     VALUES (?, ?, ?, ?, ?)`,
    [
      convention_id,
      full_name,
      role_title || null,
      email || null,
      phone || null
    ]
  );

  return result.insertId;
}

async function updateContact(id, {
  full_name,
  role_title,
  email,
  phone
}) {
  const [result] = await db.query(
    `UPDATE contacts
     SET full_name = ?,
         role_title = ?,
         email = ?,
         phone = ?
     WHERE id = ?`,
    [
      full_name,
      role_title || null,
      email || null,
      phone || null,
      id
    ]
  );

  return result.affectedRows > 0;
}

async function deleteContact(id) {
  const [result] = await db.query(
    'DELETE FROM contacts WHERE id = ?',
    [id]
  );

  return result.affectedRows > 0;
}

module.exports = {
  getContactsByConventionId,
  getContactById,
  createContact,
  updateContact,
  deleteContact
};