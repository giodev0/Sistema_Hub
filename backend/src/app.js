// Monta a aplicação Express. Usada pelo servidor local (src/index.js), pela Vercel (api/index.js) e pelos testes.
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { config as defaultConfig } from './config.js';
import { createCheckpointCalendar } from './calendar.js';
import { createPool } from './db.js';
import { createDriveHandler } from './drive.js';
import { errorHandler, HttpError } from './errors.js';
import { firebaseVerifier } from './firebase.js';
import { logger } from './logger.js';
import { createAuth } from './middleware/auth.js';
import { createResourcesRouter } from './routes/resources.js';
import { createSymplaEventsHandler, createSymplaHandler } from './sympla.js';

export function createApp({ pool = createPool(), config = defaultConfig, verifyToken } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // atrás do proxy da Vercel: o IP real vem em X-Forwarded-For

  app.use((req, res, next) => {
    req.id = randomUUID();
    res.set('X-Request-Id', req.id);
    const start = Date.now();
    res.on('finish', () => {
      logger.info('request', {
        requestId: req.id, method: req.method, path: req.originalUrl, status: res.statusCode,
        ms: Date.now() - start, userId: req.user?.id,
      });
    });
    next();
  });
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins, exposedHeaders: ['X-Request-Id'] }));
  app.use(rateLimit({
    // Por IP: na rede da Unifor muitos usuários saem pelo mesmo IP, por isso o limite é folgado.
    windowMs: 60_000, limit: config.rateLimitPerMinute, standardHeaders: 'draft-8', legacyHeaders: false,
    skip: (req) => req.method === 'OPTIONS',
    handler: (_req, res) => res.status(429).type('text/plain').send('Muitas requisições. Aguarde um minuto e tente novamente.'),
  }));
  app.use(express.json({ limit: '2mb' })); // fotos pequenas em data URL

  // Saúde: confere também o banco, para o monitoramento não dar "ok" com o MySQL fora do ar.
  app.get('/health', async (_req, res) => {
    try {
      await Promise.race([
        pool.query('SELECT 1'),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000)),
      ]);
      res.json({ ok: true, db: 'ok' });
    } catch {
      res.status(503).json({ ok: false, db: 'indisponivel' });
    }
  });

  const auth = createAuth({ pool, config, verifyToken: verifyToken || firebaseVerifier(config.firebaseProjectId) });
  app.use('/api', auth);
  app.get('/api/drive/files', createDriveHandler({ pool, credentials: config.driveServiceAccount }));
  const checkpointCalendar = createCheckpointCalendar({
    pool, calendarId: config.calendarId, credentials: config.calendarServiceAccount,
  });
  app.post('/api/checkpoints/:id/calendar', checkpointCalendar.sync);
  app.get('/api/sympla/events', createSymplaEventsHandler({ token: config.symplaToken }));
  app.get('/api/workshops/:id/sympla', createSymplaHandler({ pool, token: config.symplaToken }));
  app.use('/api', createResourcesRouter({ pool, config, checkpointCalendar }));

  app.use((_req, _res, next) => next(new HttpError(404, 'Rota não encontrada.')));
  app.use(errorHandler);
  app.locals.pool = pool;
  return app;
}
