// Regras de acesso (mesma matriz do frontend em hooks/usePermissions.js):
//  - coordenador: tudo;
//  - analista/bolsista: operações do dia a dia somente nas próprias trilhas;
//    usuários, ciclos e configurações do Hub ficam com o coordenador.
import { HttpError } from './errors.js';

export const isCoord = (user) => user.perfil === 'coordenador';

/** Trilhas às quais um registro pertence; null = registro geral, sem trilha. */
async function trilhasDoRegistro(conn, cfg, record) {
  if (cfg.scope === 'self') return [record.trilha];
  if (cfg.scope === 'trilhas') return record.trilhas || [];
  if (cfg.scope === 'startup' || cfg.scope === 'docs') {
    if (!record.startupId) return cfg.scope === 'docs' ? null : [];
    const [rows] = await conn.query('SELECT trilha FROM startups WHERE id = ?', [record.startupId]);
    return rows[0] ? [rows[0].trilha] : [];
  }
  return null;
}

/**
 * Confere se o usuário pode gravar. Em edições, before é o registro atual e after o resultado:
 * os dois precisam estar no escopo (senão daria para "puxar" um registro de outra trilha).
 */
export async function assertCanWrite(conn, user, name, cfg, { before, after, patch }) {
  if (isCoord(user)) return;
  const deny = () => { throw new HttpError(403, 'Sem permissão para alterar este registro.'); };

  if (name === 'users') {
    // Qualquer usuário registra o próprio último acesso; o resto é do coordenador.
    const selfAccess = before?.id === user.id && patch && Object.keys(patch).every((k) => k === 'ultimoAcesso');
    if (!selfAccess) deny();
    return;
  }
  if (name === 'ciclos') {
    // O Demo Day do ciclo pode ser editado pelas trilhas (o botão aparece para todos os perfis).
    const onlyDemoDay = before && patch && Object.keys(patch).every((k) => k === 'demoDay');
    if (!onlyDemoDay) deny();
    return;
  }
  if (cfg.writeCoordOnly) deny();

  const mine = new Set(user.trilhas);
  if (cfg.scope === 'trilhas') {
    // Workshops podem ser compartilhados entre trilhas: basta participar de uma delas,
    // mas ninguém inclui no workshop uma trilha que não é sua.
    const original = before ? before.trilhas || [] : [];
    const final = after.trilhas || [];
    if (before && !original.some((tr) => mine.has(tr))) deny();
    if (!final.some((tr) => mine.has(tr))) deny();
    if (final.some((tr) => !original.includes(tr) && !mine.has(tr))) deny();
    return;
  }
  for (const record of [before, after].filter(Boolean)) {
    const trilhas = await trilhasDoRegistro(conn, cfg, record);
    if (trilhas === null) continue; // registro geral (mentores, marcos, documentos do Hub)
    if (!trilhas.length || !trilhas.every((tr) => mine.has(tr))) deny();
  }
}

/** Monta o SELECT da listagem com o filtro de trilha para analistas/bolsistas. */
export function listQuery(table, cfg, user) {
  if (cfg.coordReadOnly) {
    // Não coordenadores recebem apenas os próprios registros de auditoria (contagens da barra lateral).
    if (!isCoord(user)) return { sql: `SELECT * FROM ${table} WHERE usuario_id = ? ORDER BY data DESC LIMIT 200`, params: [user.id] };
    return { sql: `SELECT * FROM ${table} ORDER BY data DESC LIMIT 5000`, params: [] };
  }
  let sql = `SELECT t.* FROM ${table} t`;
  const params = [];
  if (!isCoord(user) && cfg.scope) {
    const tr = user.trilhas.length ? user.trilhas : ['__nenhuma__'];
    if (cfg.scope === 'self') { sql += ' WHERE t.trilha IN (?)'; params.push(tr); }
    if (cfg.scope === 'startup') { sql += ' JOIN startups s ON s.id = t.startup_id WHERE s.trilha IN (?)'; params.push(tr); }
    if (cfg.scope === 'docs') { sql += ' LEFT JOIN startups s ON s.id = t.startup_id WHERE t.startup_id IS NULL OR s.trilha IN (?)'; params.push(tr); }
    if (cfg.scope === 'trilhas') { sql += ` WHERE ${tr.map(() => 'JSON_CONTAINS(t.trilhas, JSON_QUOTE(?))').join(' OR ')}`; params.push(...tr); }
  }
  return { sql, params };
}
