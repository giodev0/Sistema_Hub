// Rotas dos recursos cadastrados em RESOURCES: GET lista, POST cria, PATCH edita, DELETE exclui.
// Toda gravação roda em transação junto com o registro em audit_api (quem, quando, o quê).
import { Router } from 'express';
import { isInstitutionalEmail } from '../institutionalEmail.js';
import { randomUUID } from 'node:crypto';
import { withTransaction } from '../db.js';
import { HttpError } from '../errors.js';
import { assertCanWrite, listQuery } from '../permissions.js';
import { RESOURCES } from '../resources.js';
import { fromRow, toRow } from '../rowMapper.js';
import { ID, validate } from '../validation.js';

async function findById(conn, table, id, cfg, { lock = false } = {}) {
  const [rows] = await conn.query(`SELECT * FROM ${table} WHERE id = ?${lock ? ' FOR UPDATE' : ''}`, [id]);
  return rows[0] ? fromRow(rows[0], cfg) : null;
}

async function logApi(conn, req, acao, registroId) {
  await conn.query('INSERT INTO audit_api SET ?', [{
    id: randomUUID(), usuario_id: req.user.id, metodo: req.method, recurso: req.table, registro_id: registroId, acao,
  }]);
}

/** Só um ciclo pode ser o atual. */
async function keepSingleCurrentCycle(conn, table, record) {
  if (table === 'ciclos' && record.atual) await conn.query('UPDATE ciclos SET atual = 0 WHERE id <> ?', [record.id]);
}

function normalize(table, body) {
  if (table === 'users' && typeof body.email === 'string') body.email = body.email.trim().toLowerCase();
  return body;
}

export function createResourcesRouter({ pool, config, checkpointCalendar }) {
  const router = Router();

  router.param('resource', (req, _res, next, name) => {
    const cfg = Object.hasOwn(RESOURCES, name) ? RESOURCES[name] : null;
    if (!cfg) return next(new HttpError(404, 'Recurso inexistente.'));
    req.cfg = cfg;
    req.table = name;
    next();
  });

  router.param('id', (_req, _res, next, id) => (ID.test(id) ? next() : next(new HttpError(400, 'Identificador inválido.'))));

  router.get('/:resource', async (req, res) => {
    const { sql, params } = listQuery(req.table, req.cfg, req.user);
    const [rows] = await pool.query(sql, params);
    res.json(rows.map((r) => fromRow(r, req.cfg)));
  });

  router.post('/:resource', async (req, res) => {
    const { cfg, table, user } = req;
    const body = normalize(table, { ...req.body });
    if (table === 'audit') {
      // Ninguém registra auditoria em nome de outra pessoa nem com outra data.
      body.usuarioId = user.id;
      body.data = new Date().toISOString();
    }
    if (table === 'users' && body.email && !isInstitutionalEmail(body.email, config.allowedEmailDomains)) {
      throw new HttpError(400, 'Use um e-mail institucional da Unifor.');
    }
    validate(body, cfg);
    if (body.id !== undefined && (typeof body.id !== 'string' || !ID.test(body.id))) throw new HttpError(400, 'Identificador inválido.');
    const id = body.id || randomUUID();

    const created = await withTransaction(pool, async (conn) => {
      await assertCanWrite(conn, user, table, cfg, { after: body });
      await conn.query(`INSERT INTO ${table} SET ?`, [{ id, ...toRow(body, cfg) }]);
      const record = await findById(conn, table, id, cfg);
      await keepSingleCurrentCycle(conn, table, record);
      await logApi(conn, req, 'criacao', id);
      return record;
    });
    res.status(201).json(created);
  });

  router.patch('/:resource/:id', async (req, res) => {
    const { cfg, table, user } = req;
    if (cfg.appendOnly) throw new HttpError(405, 'Registros de auditoria não podem ser alterados.');
    const patch = normalize(table, { ...req.body });
    if (table === 'users' && patch.email && !isInstitutionalEmail(patch.email, config.allowedEmailDomains)) {
      throw new HttpError(400, 'Use um e-mail institucional da Unifor.');
    }
    validate(patch, cfg, { partial: true });

    const updated = await withTransaction(pool, async (conn) => {
      const before = await findById(conn, table, req.params.id, cfg, { lock: true });
      if (!before) throw new HttpError(404, 'Registro não encontrado.');
      const known = Object.fromEntries(Object.keys(cfg.fields).filter((f) => f in patch).map((f) => [f, patch[f]]));
      await assertCanWrite(conn, user, table, cfg, { before, after: { ...before, ...known }, patch: known });
      const row = toRow(known, cfg);
      if (Object.keys(row).length) await conn.query(`UPDATE ${table} SET ? WHERE id = ?`, [row, req.params.id]);
      const record = await findById(conn, table, req.params.id, cfg);
      await keepSingleCurrentCycle(conn, table, record);
      await logApi(conn, req, 'edicao', req.params.id);
      return record;
    });
    res.json(updated);
  });

  router.delete('/:resource/:id', async (req, res) => {
    const { cfg, table, user } = req;
    if (cfg.appendOnly) throw new HttpError(405, 'Registros de auditoria não podem ser excluídos.');
    if (cfg.noDelete) throw new HttpError(405, 'Este tipo de registro não pode ser excluído; use o arquivamento.');

    await withTransaction(pool, async (conn) => {
      const before = await findById(conn, table, req.params.id, cfg, { lock: true });
      if (!before) return; // excluir duas vezes não é erro
      await assertCanWrite(conn, user, table, cfg, { before, after: before });
      if (table === 'checkpoints') {
        if (before.status !== 'agendado') throw new HttpError(409, 'Somente checkpoints agendados podem ser desmarcados.');
        await checkpointCalendar.remove(before.id);
      }
      await conn.query(`DELETE FROM ${table} WHERE id = ?`, [req.params.id]);
      await logApi(conn, req, 'exclusao', req.params.id);
    });
    res.status(204).end();
  });

  return router;
}
