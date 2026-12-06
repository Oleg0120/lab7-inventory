const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');

const BASE_URL = process.env.BASE_URL || 'http://localhost:8080';

// id — 8 hex-символів
function generateId() {
  return crypto.randomBytes(4).toString('hex');
}

function toItem(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    photoUrl: `${BASE_URL}/api/items/${row.id}/photo`,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

async function createItem({ name, description, photoFilename }) {
  const id = generateId();
  const row = await db.one(
    `INSERT INTO items (id, name, description, photo_filename)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, description, photo_filename, created_at, updated_at`,
    [id, name, description || '', photoFilename]
  );
  return toItem(row);
}

async function listItems() {
  const rows = await db.manyOrNone(
    `SELECT id, name, description, photo_filename, created_at, updated_at
     FROM items ORDER BY created_at DESC`
  );
  return rows.map(toItem);
}

async function getItem(id) {
  const row = await db.oneOrNone(
    `SELECT id, name, description, photo_filename, created_at, updated_at
     FROM items WHERE id = $1`,
    [id]
  );
  return row || null;
}

async function updateItem(id, { name, description }) {
  const row = await db.oneOrNone(
    `UPDATE items
     SET name = COALESCE($2, name),
         description = COALESCE($3, description),
         updated_at = now()
     WHERE id = $1
     RETURNING id, name, description, photo_filename, created_at, updated_at`,
    [id, name, description]
  );
  return row ? toItem(row) : null;
}

async function replacePhoto(id, newFilename, photoDir) {
  const row = await db.oneOrNone(
    `UPDATE items SET photo_filename = $2, updated_at = now()
     WHERE id = $1
     RETURNING id, name, description, photo_filename, created_at, updated_at`,
    [id, newFilename]
  );
  if (!row) return null;
  // старий файл прибираємо (не критично, якщо не вдалось)
  return toItem(row);
}

async function deleteItem(id, photoDir) {
  const row = await db.oneOrNone(
    `DELETE FROM items WHERE id = $1
     RETURNING id, photo_filename`,
    [id]
  );
  return row || null;
}

module.exports = {
  generateId,
  toItem,
  createItem,
  listItems,
  getItem,
  updateItem,
  replacePhoto,
  deleteItem,
};
