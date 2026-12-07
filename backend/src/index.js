// Servidor local (npm run dev / npm start). Na Vercel o ponto de entrada é api/index.js.
import { createApp } from './app.js';
import { config } from './config.js';
import { logger } from './logger.js';

const app = createApp();
const { pool } = app.locals;

try {
  await pool.query('SELECT 1');
} catch (e) {
  logger.error('Não foi possível conectar ao MySQL. Confira as variáveis DB_* ou DATABASE_URL no .env.', { code: e.code, error: e.message });
  process.exit(1);
}

const server = app.listen(config.port, () => logger.info(`API do Unifor Hub em http://localhost:${config.port}`));

process.on('unhandledRejection', (e) => logger.error('Promise rejeitada sem tratamento', { error: e?.message, stack: e?.stack }));

// Desligamento limpo: termina as requisições em andamento e fecha as conexões com o banco.
const shutdown = (signal) => {
  logger.info(`Encerrando (${signal})`);
  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
