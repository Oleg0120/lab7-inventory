require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const db = require('./db');
const { parseCli } = require('./cli');

// У Docker аргументи приходять через змінні середовища.
// Локально — через справжній командний рядок process.argv.
const isDocker = !!(process.env.SERVER_ADDRESS && process.env.SERVER_PORT && process.env.PHOTO_DIR);

const argv = isDocker
  ? [
      'node', 'server',
      '--server-address', process.env.SERVER_ADDRESS,
      '--port', process.env.SERVER_PORT,
      '--photo-dir', process.env.PHOTO_DIR,
    ]
  : process.argv; // локально: справжні аргументи CLI (commander сам перевірить обов'язковість)

const cliArgs = parseCli(argv);

fs.mkdirSync(cliArgs.photoDir, { recursive: true });

const app = express();
app.use(express.json());

app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1 AS ok');
    res.json({ status: 'ok', db: 'up' });
  } catch (err) {
    console.error('DB health error:', err.message);
    res.status(503).json({ status: 'error', db: 'down' });
  }
});

const PORT = cliArgs.port;
app.listen(PORT, cliArgs.serverAddress, () => {
  console.log(`Server listening on http://${cliArgs.serverAddress}:${PORT}`);
});
