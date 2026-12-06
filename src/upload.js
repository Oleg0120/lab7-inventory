const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

// Дозволені типи зображень
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

function createUploader(photoDir) {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, photoDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      const base = crypto.randomBytes(16).toString('hex');
      cb(null, `${base}${ext}`);
    },
  });

  return multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 МБ
    fileFilter: (req, file, cb) => {
      if (!ALLOWED_MIME.has(file.mimetype)) {
        return cb(new Error('FILE_NOT_IMAGE'));
      }
      cb(null, true);
    },
  });
}

module.exports = { createUploader, ALLOWED_MIME };
