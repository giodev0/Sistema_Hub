// Cria o primeiro ciclo (a tela de ciclos só mostra "+ Novo ciclo" quando já existe algum ciclo).
// Uso: npm run create-cycle -- 2026-2027 2026-02-01 2027-01-31
import { randomUUID } from 'node:crypto';
import { createPool } from '../src/db.js';
import { t } from '../src/validation.js';

const [nome, inicio, fim] = process.argv.slice(2);
if (!nome || t.str(20).check(nome) || t.date().check(inicio || '') || t.date().check(fim || '') || fim < inicio) {
  console.error('Uso: npm run create-cycle -- 2026-2027 2026-02-01 2027-01-31  (nome até 20 caracteres; fim depois do início)');
  process.exit(1);
}

const pool = createPool();
const conn = await pool.getConnection();
try {
  const id = randomUUID();
  await conn.beginTransaction();
  await conn.query('UPDATE ciclos SET atual = 0');
  await conn.query('INSERT INTO ciclos SET ?', [{
    id, nome, inicio, fim, atual: 1,
    demo_day: JSON.stringify({ data: '', local: 'Unifor Hub', startupsPrevistas: 0, materialUrl: '' }),
  }]);
  await conn.query('INSERT INTO marcos SET ?', [{ id: randomUUID(), ciclo_id: id, tipo: 'inicio', titulo: 'Início do ciclo', data: inicio, descricao: '' }]);
  await conn.commit();
  console.log(`Ciclo ${nome} criado e marcado como atual.`);
} catch (e) {
  await conn.rollback().catch(() => {});
  console.error(e.code === 'ER_DUP_ENTRY' ? 'Já existe um ciclo com esse nome.' : `Erro: ${e.code || ''} ${e.message}`);
  process.exitCode = 1;
} finally {
  conn.release();
  await pool.end();
}
