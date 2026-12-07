import mysql from 'mysql2/promise';
import { readFileSync } from 'node:fs';
import { IS_PRODUCTION } from './config.js';

/**
 * Certificado da autoridade do banco (o Aiven assina com um certificado próprio, não público).
 * DB_SSL_CA: conteúdo PEM (na Vercel, cole o texto; "\n" literais também funcionam).
 * DB_SSL_CA_FILE: caminho do arquivo .pem (uso local).
 */
function sslCa(env) {
  if (env.DB_SSL_CA) return env.DB_SSL_CA.replace(/\\n/g, '\n');
  if (env.DB_SSL_CA_FILE) return readFileSync(env.DB_SSL_CA_FILE, 'utf8');
  return undefined;
}

/** Opções de conexão: DATABASE_URL (mysql://usuario:senha@host:porta/banco) ou as variáveis DB_*. */
export function connectionOptions(env = process.env) {
  const base = env.DATABASE_URL
    ? (() => {
      const url = new URL(env.DATABASE_URL);
      return {
        host: url.hostname,
        port: Number(url.port || 3306),
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: url.pathname.replace(/^\//, '') || 'unifor_hub',
      };
    })()
    : {
      host: env.DB_HOST || 'localhost',
      port: Number(env.DB_PORT || 3306),
      user: env.DB_USER || 'root',
      password: env.DB_PASSWORD || '',
      database: env.DB_NAME || 'unifor_hub',
    };
  // Bancos em nuvem (Aiven, TiDB, PlanetScale...) exigem TLS; a URI do Aiven já traz ssl-mode=REQUIRED.
  const wantsSsl = env.DB_SSL === 'true' || /[?&]ssl-mode=(required|verify)/i.test(env.DATABASE_URL || '');
  return {
    ...base,
    ssl: wantsSsl ? { ca: sslCa(env), rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED !== 'false', minVersion: 'TLSv1.2' } : undefined,
    connectTimeout: 10000,
    dateStrings: true, // DATE/DATETIME voltam como texto; o rowMapper converte DATETIME para ISO (UTC)
    supportBigNumbers: true,
  };
}

export function createPool(env = process.env) {
  const pool = mysql.createPool({
    ...connectionOptions(env),
    // Na Vercel cada instância da função abre o próprio pool: poucas conexões por instância.
    connectionLimit: Number(env.DB_CONNECTION_LIMIT || (IS_PRODUCTION ? 3 : 10)),
    maxIdle: 2,
    idleTimeout: 60000,
    enableKeepAlive: true,
  });
  // Todas as datas são gravadas e lidas em UTC, inclusive os DEFAULT CURRENT_TIMESTAMP.
  // A fila da conexão garante que o SET roda antes da primeira consulta.
  pool.pool.on('connection', (conn) => conn.query("SET time_zone = '+00:00'", () => {}));
  return pool;
}

/** Executa fn dentro de uma transação; desfaz tudo se algo falhar. */
export async function withTransaction(pool, fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
}
