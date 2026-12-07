// Sobe um MySQL 8.4 temporário para desenvolvimento, sem instalar o MySQL no computador.
// Uso: npm run dev:db  (os dados somem ao encerrar o processo)
import { createDB } from 'mysql-memory-server';

const port = Number(process.env.DEV_DB_PORT || 3307);
const db = await createDB({ version: '8.4.x', port, dbName: 'unifor_hub', logLevel: 'ERROR' });
console.log(`MySQL ${db.mysql.version} em 127.0.0.1:${db.port} (usuário ${db.username}, sem senha, banco ${db.dbName})`);
console.log('Use no .env: DB_HOST=127.0.0.1, DB_PORT=' + db.port + ', DB_USER=' + db.username + ', DB_PASSWORD= e rode npm run db:migrate');

const stop = async () => { await db.stop(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
setInterval(() => {}, 1 << 30); // mantém o processo vivo
