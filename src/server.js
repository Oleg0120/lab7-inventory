require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const yaml = require('js-yaml');
const swaggerUi = require('swagger-ui-express');
const db = require('./db');
const { parseCli } = require('./cli');
const { buildRouter } = require('./routes');

const isDocker = !!(process.env.SERVER_ADDRESS && process.env.SERVER_PORT && process.env.PHOTO_DIR);

const argv = isDocker
  ? [
      'node', 'server',
      '--server-address', process.env.SERVER_ADDRESS,
      '--port', process.env.SERVER_PORT,
      '--photo-dir', process.env.PHOTO_DIR,
    ]
  : process.argv;

const cliArgs = parseCli(argv);
fs.mkdirSync(cliArgs.photoDir, { recursive: true });

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health
app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1 AS ok');
    res.json({ status: 'ok', db: 'up' });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'down' });
  }
});

// Swagger UI з openapi.yaml
const openapiPath = path.join(__dirname, '..', 'openapi.yaml');
const openapiDocument = yaml.load(fs.readFileSync(openapiPath, 'utf8'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));

// Маршрути API та форм
app.use(buildRouter({ photoDir: cliArgs.photoDir }));

// 405: шлях існує, але метод не підтримується
const METHOD_MAP = {
  '/api/items': ['GET'],
  '/api/items/:id': ['GET', 'PATCH', 'DELETE'],
  '/api/items/:id/photo': ['GET', 'PUT'],
  '/register': ['GET', 'POST'],
  '/search': ['GET'],
};

app.use((req, res, next) => {
  for (const [pattern, allowed] of Object.entries(METHOD_MAP)) {
    // грубе порівняння за формою шляху
    const regex = new RegExp('^' + pattern.replace(/:[^/]+/g, '[^/]+') + '$');
    if (regex.test(req.path) && !allowed.includes(req.method)) {
      res.set('Allow', allowed.join(', '));
      return res.status(405).json({
        error: { code: 'METHOD_NOT_ALLOWED', message: `method ${req.method} not allowed` },
      });
    }
  }
  next();
});

// Централізована обробка помилок
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'malformed JSON body' } });
  }
  if (err.message === 'FILE_NOT_IMAGE' || err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'file must be a valid image (jpeg/png/webp), max 5MB' } });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'internal server error' } });
});

const PORT = cliArgs.port;
app.listen(PORT, cliArgs.serverAddress, () => {
  console.log(`Server listening on http://${cliArgs.serverAddress}:${PORT}`);
});
