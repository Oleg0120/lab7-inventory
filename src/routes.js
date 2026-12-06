const express = require('express');
const path = require('path');
const fs = require('fs');
const items = require('./items');
const { createUploader } = require('./upload');

function sendError(res, status, code, message) {
  res.status(status).json({ error: { code, message } });
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function page(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="uk"><head><meta charset="UTF-8"><title>${title}</title>
<style>
body{font-family:sans-serif;max-width:600px;margin:40px auto}
.result{margin-top:20px;padding:12px;border:1px solid #ccc}
img{max-width:200px;display:block;margin-top:8px}
.err{color:red;font-weight:bold}
</style></head><body>${bodyHtml}</body></html>`;
}

function buildRouter({ photoDir }) {
  const router = express.Router();
  const upload = createUploader(photoDir);

  // ====== GET /register (статична HTML-форма) ======
  router.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'register.html'));
  });

  // ====== POST /register (multipart) ======
  router.post('/register', upload.single('photo'), async (req, res) => {
    try {
      const name = (req.body.inventory_name || '').trim();
      if (!name) {
        if (req.file) fs.unlinkSync(req.file.path);
        return res.status(400).type('html')
          .send(page('Помилка', '<p class="err">Помилка: назва обов\u2019язкова</p><a href="/register">Назад</a>'));
      }
      if (!req.file) {
        return res.status(400).type('html')
          .send(page('Помилка', '<p class="err">Помилка: фото обов\u2019язкове</p><a href="/register">Назад</a>'));
      }
      await items.createItem({
        name,
        description: req.body.description || '',
        photoFilename: req.file.filename,
      });
      res.redirect(303, '/register?ok=1');
    } catch (err) {
      if (req.file) try { fs.unlinkSync(req.file.path); } catch {}
      const msg = err.message === 'FILE_NOT_IMAGE'
        ? 'файл не є зображенням (дозволено jpeg, png, webp)'
        : err.message;
      res.status(400).type('html')
        .send(page('Помилка', `<p class="err">Помилка: ${escapeHtml(msg)}</p><a href="/register">Назад</a>`));
    }
  });

  // ====== GET /search (сервер сам рендерить результат) ======
  router.get('/search', async (req, res, next) => {
    try {
      const searchId = (req.query.id || '').trim();
      const withPhoto = req.query.includePhoto !== undefined;
      if (!searchId) {
        return res.sendFile(path.join(__dirname, '..', 'public', 'search.html'));
      }
      const row = await items.getItem(searchId);
const item = row ? items.toItem(row) : null;

      let resultHtml;
      if (!item) {
        resultHtml = '<div class="result"><span class="err">Річ не знайдена</span></div>';
      } else {
        const photoBlock = withPhoto
          ? `<p>Фото: <a href="${escapeHtml(item.photoUrl)}">${escapeHtml(item.photoUrl)}</a></p>
             <img src="${escapeHtml(item.photoUrl)}" alt="фото">`
          : '';
        resultHtml = `<div class="result">
          <strong>${escapeHtml(item.name)}</strong><br>
          Опис: ${escapeHtml(item.description)}<br>
          ID: ${escapeHtml(item.id)}<br>
          ${photoBlock}
        </div>`;
      }
      const formHtml = `<h1>Inventory Search</h1>
        <form action="/search" method="GET">
          <label for="id">ID:</label>
          <input type="text" id="id" name="id" required value="${escapeHtml(searchId)}">
          <input type="checkbox" id="includePhoto" name="includePhoto" ${withPhoto ? 'checked' : ''}>
          <label for="includePhoto">Include photo in description</label>
          <button type="submit">Search</button>
        </form>`;
      res.type('html').send(page('Результат пошуку', formHtml + resultHtml));
    } catch (err) { next(err); }
  });

  // ====== JSON CRUD ======
  router.get('/api/items', async (req, res, next) => {
    try {
      res.json(await items.listItems());
    } catch (err) { next(err); }
  });

  router.get('/api/items/:id', async (req, res, next) => {
    try {
      const item = await items.getItem(req.params.id);
      if (!item) return sendError(res, 404, 'NOT_FOUND', 'item not found');
      res.json(items.toItem(item));
    } catch (err) { next(err); }
  });

  router.patch('/api/items/:id', async (req, res, next) => {
    try {
      const { name, description } = req.body || {};
      if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'name must be a non-empty string');
      }
      if (description !== undefined && typeof description !== 'string') {
        return sendError(res, 400, 'VALIDATION_ERROR', 'description must be a string');
      }
      const item = await items.updateItem(req.params.id, {
        name: name !== undefined ? name.trim() : null,
        description: description !== undefined ? description : null,
      });
      if (!item) return sendError(res, 404, 'NOT_FOUND', 'item not found');
      res.json(item);
    } catch (err) { next(err); }
  });

  router.delete('/api/items/:id', async (req, res, next) => {
    try {
      const deleted = await items.deleteItem(req.params.id, photoDir);
      if (!deleted) return sendError(res, 404, 'NOT_FOUND', 'item not found');
      try { fs.unlinkSync(path.join(photoDir, deleted.photo_filename)); } catch {}
      res.status(204).end();
    } catch (err) { next(err); }
  });

  // ====== GET фото ======
  router.get('/api/items/:id/photo', async (req, res, next) => {
    try {
      const item = await items.getItem(req.params.id);
      if (!item) return sendError(res, 404, 'NOT_FOUND', 'item not found');
      const photoPath = path.join(photoDir, item.photo_filename);
      if (!fs.existsSync(photoPath)) {
        return sendError(res, 404, 'NOT_FOUND', 'photo not found');
      }
      res.sendFile(photoPath);
    } catch (err) { next(err); }
  });

  // ====== PUT фото ======
  router.put('/api/items/:id/photo', upload.single('photo'), async (req, res, next) => {
    try {
      if (!req.file) return sendError(res, 400, 'VALIDATION_ERROR', 'photo file required');
      const item = await items.replacePhoto(req.params.id, req.file.filename, photoDir);
      if (!item) {
        try { fs.unlinkSync(req.file.path); } catch {}
        return sendError(res, 404, 'NOT_FOUND', 'item not found');
      }
      res.json(item);
    } catch (err) {
      if (req.file) try { fs.unlinkSync(req.file.path); } catch {}
      next(err);
    }
  });

  return router;
}

module.exports = { buildRouter };
