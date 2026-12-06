const { Command } = require('commander');

function parseCli(argv) {
  const program = new Command();

  program
    .requiredOption('-a, --server-address <address>', 'адреса, на якій слухає сервер')
    .requiredOption('-p, --port <port>', 'порт сервера')
    .requiredOption('-d, --photo-dir <dir>', 'директорія для зберігання фото');

  program.exitOverride(); // не виходити одразу — дати перехопити помилку
  try {
    program.parse(argv);
  } catch (err) {
    console.error('Помилка аргументів:', err.message);
    process.exit(1);
  }

  const opts = program.opts();
  const port = Number(opts.port);

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    console.error(`Помилка: --port має бути числом 1..65535, отримано "${opts.port}"`);
    process.exit(1);
  }

  return {
    serverAddress: opts.serverAddress,
    port,
    photoDir: opts.photoDir,
  };
}

module.exports = { parseCli };
