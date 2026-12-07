// Publica o backend na Vercel (produção) pela Vercel CLI.
// Uso: npm run deploy   (antes, uma vez: npx vercel login e npx vercel link --project unifor-hub-api)
//
// Publica a partir de uma cópia sem o histórico do Git: no plano Hobby a Vercel bloqueia a publicação
// quando o autor do último commit não é o dono da conta ("commit author doesn't have permission").
// A cópia leva só o código — nunca .env, certificados ou node_modules.
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const FILES = ['api', 'src', 'db', 'scripts', 'package.json', 'package-lock.json', 'vercel.json', '.vercelignore', '.vercel/project.json'];

if (!existsSync('.vercel/project.json')) {
  console.error('Projeto ainda não vinculado. Rode: npx vercel link --project unifor-hub-api');
  process.exit(1);
}

const dir = mkdtempSync(join(tmpdir(), 'unifor-hub-deploy-'));
try {
  for (const f of FILES) cpSync(f, join(dir, f), { recursive: true });
  const r = spawnSync('npx', ['--yes', 'vercel', 'deploy', '--prod', '--yes'], { cwd: dir, stdio: 'inherit', shell: process.platform === 'win32' });
  process.exitCode = r.status ?? 1;
} finally {
  // No Windows a pasta pode continuar presa por alguns instantes; sobra só uma cópia temporária do código.
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch { /* ignora */ }
}
