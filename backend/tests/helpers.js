// Sobe um MySQL 8.4 temporário, aplica o schema e inicia a API com um verificador de token falso.
// Com TEST_DATABASE_URL definido, usa esse banco em vez de baixar/subir um MySQL.
import { createDB } from 'mysql-memory-server';
import { config as baseConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db.js';
import { migrate } from '../scripts/migrate.js';

process.env.LOG_LEVEL = 'silent';

// Tokens falsos: "ok:email" (verificado), "unverified:email", "expired", "firebase-down".
export async function fakeVerifyToken(token) {
  if (token === 'expired') throw Object.assign(new Error('expired'), { code: 'auth/id-token-expired' });
  if (token === 'firebase-down') throw new Error('getaddrinfo ENOTFOUND www.googleapis.com');
  const [kind, email] = token.split(':');
  if (kind === 'ok') return { email, email_verified: true };
  if (kind === 'unverified') return { email, email_verified: false };
  throw Object.assign(new Error('bad'), { code: 'auth/argument-error' });
}

export const USERS = {
  coord: { id: 'u-coord', nome: 'Coord', email: 'coord@edu.unifor.br', perfil: 'coordenador', trilhas: ['pre_aceleracao', 'aceleracao', 'incubacao'] },
  ana: { id: 'u-ana', nome: 'Ana', email: 'ana@edu.unifor.br', perfil: 'analista', trilhas: ['aceleracao'] },
  bia: { id: 'u-bia', nome: 'Bia', email: 'bia@edu.unifor.br', perfil: 'bolsista', trilhas: ['incubacao'] },
  ina: { id: 'u-ina', nome: 'Ina', email: 'ina@edu.unifor.br', perfil: 'analista', trilhas: ['aceleracao'], status: 'inativo' },
};

export async function startTestApi() {
  let db = null;
  const env = { ...process.env };
  if (process.env.TEST_DATABASE_URL) {
    env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  } else {
    db = await createDB({ version: '8.4.x', dbName: 'unifor_hub_test', logLevel: 'ERROR' });
    Object.assign(env, { DATABASE_URL: `mysql://${db.username}@127.0.0.1:${db.port}/unifor_hub_test`, DB_SSL: 'false' });
  }
  await migrate(env);
  const pool = createPool(env);
  for (const u of Object.values(USERS)) {
    await pool.query('INSERT INTO users SET ?', [{ status: 'ativo', ...u, trilhas: JSON.stringify(u.trilhas) }]);
  }

  const config = { ...baseConfig, devBypass: false, requireEmailVerified: true, rateLimitPerMinute: 100000 };
  const app = createApp({ pool, config, verifyToken: fakeVerifyToken });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;

  /** Faz uma chamada como o usuário indicado (chave de USERS) ou com um token qualquer. */
  async function api(method, path, { as = 'coord', token, body, raw } = {}) {
    const auth = token ?? (as ? `ok:${USERS[as].email}` : null);
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
      body: raw ?? (body ? JSON.stringify(body) : undefined),
    });
    const text = await res.text();
    let data = text;
    try { data = JSON.parse(text); } catch { /* texto simples */ }
    return { status: res.status, data, headers: res.headers };
  }

  async function stop() {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
    if (db) await db.stop();
  }

  return { api, pool, base, config, stop };
}
