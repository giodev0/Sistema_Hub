// Cria o primeiro usuário coordenador (necessário para entrar no sistema e cadastrar os demais).
// Uso: npm run create-coordinator -- "Rodrigo Batista" rodrigo.batista@edu.unifor.br
import { randomUUID } from 'node:crypto';
import { isInstitutionalEmail } from '../src/institutionalEmail.js';
import { config } from '../src/config.js';
import { createPool } from '../src/db.js';

const [nome, rawEmail] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();
if (!nome?.trim() || !email) {
  console.error('Uso: npm run create-coordinator -- "Nome" email@edu.unifor.br');
  process.exit(1);
}
if (!isInstitutionalEmail(email, config.allowedEmailDomains)) {
  console.error('Use um e-mail institucional da Unifor.');
  process.exit(1);
}

const pool = createPool();
try {
  await pool.query('INSERT INTO users SET ?', [{
    id: randomUUID(), nome: nome.trim(), email, perfil: 'coordenador',
    trilhas: JSON.stringify(['pre_aceleracao', 'aceleracao', 'incubacao']), status: 'ativo',
  }]);
  console.log(`Coordenador ${nome.trim()} criado.`);
} catch (e) {
  console.error(e.code === 'ER_DUP_ENTRY' ? 'Já existe um usuário com esse e-mail.' : `Erro: ${e.code || ''} ${e.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
