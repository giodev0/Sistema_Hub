// Cria o banco (se faltar) e as tabelas de db/schema.sql. Pode ser executado de novo sem apagar dados.
// Uso: npm run db:migrate
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import mysql from 'mysql2/promise';
import { connectionOptions } from '../src/db.js';

export async function migrate(env = process.env) {
  const { database, ...server } = connectionOptions(env);
  if (!/^\w+$/.test(database)) throw new Error(`Nome de banco inválido: ${database}`);

  const admin = await mysql.createConnection(server);
  try {
    await admin.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } catch (e) {
    // Em bancos gerenciados o usuário pode não ter permissão de criar bancos; o banco já existe.
    if (e.code !== 'ER_DBACCESS_DENIED_ERROR' && e.code !== 'ER_ACCESS_DENIED_ERROR') throw e;
  } finally {
    await admin.end();
  }

  const conn = await mysql.createConnection({ ...server, database, multipleStatements: true });
  try {
    const sql = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
    await conn.query(sql);
  } finally {
    await conn.end();
  }
  return database;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await import('dotenv/config');
  try {
    const db = await migrate();
    console.log(`Esquema aplicado no banco ${db}.`);
  } catch (e) {
    console.error(`Falha na migração: ${e.code || ''} ${e.message}`);
    process.exit(1);
  }
}
