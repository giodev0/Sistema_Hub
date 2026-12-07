import { HttpError } from './errors.js';
import { isCoord } from './permissions.js';
import { RESOURCES } from './resources.js';
import { fromRow } from './rowMapper.js';
import { ID } from './validation.js';

const API = 'https://api.sympla.com.br/public/v1.6.0/events';
const EVENT_ID = /^[A-Za-z0-9_-]{1,120}$/;
const PAGE_SIZE = 500;
const MAX_PAGES = 20;

const normalizeEmail = (email) => typeof email === 'string' ? email.trim().toLowerCase() : '';

function suggestAttendance(participants, founders) {
  const startupsByEmail = new Map();
  for (const founder of founders) {
    const email = normalizeEmail(founder.email);
    if (!email) continue;
    const startups = startupsByEmail.get(email) ?? new Set();
    startups.add(founder.startup_id);
    startupsByEmail.set(email, startups);
  }

  const inscritos = new Set();
  const presencas = new Set();
  let semCorrespondencia = 0;
  let ambiguos = 0;
  for (const participant of participants) {
    const startups = startupsByEmail.get(normalizeEmail(participant.email));
    if (!startups) {
      semCorrespondencia += 1;
    } else if (startups.size > 1) {
      ambiguos += 1;
    } else {
      const [startupId] = startups;
      inscritos.add(startupId);
      if (participant.checkin?.check_in === true) presencas.add(startupId);
    }
  }
  return { inscritos: [...inscritos], presencas: [...presencas], total: participants.length, semCorrespondencia, ambiguos };
}

function requireSympla(user, token) {
  if (!isCoord(user)) throw new HttpError(403, 'Somente o coordenador pode consultar a Sympla.');
  if (!token) throw new HttpError(503, 'A integração com o Sympla ainda precisa ser configurada.');
}

async function fetchJson(url, options, fetchImpl) {
  try {
    const response = await fetchImpl(url, options);
    if ([401, 403, 404].includes(response.status)) {
      throw new HttpError(502, 'Evento inacessível na Sympla. Confira o ID e o acesso da conta organizadora.');
    }
    if (!response.ok) throw new Error();
    return await response.json();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(502, 'Não foi possível consultar o Sympla. Tente novamente.');
  }
}

export function createSymplaEventsHandler({ token, fetchImpl = fetch }) {
  return async (req, res) => {
    requireSympla(req.user, token);
    const { cursor } = req.query;
    if (cursor !== undefined && (typeof cursor !== 'string' || cursor.length > 4096)) {
      throw new HttpError(400, 'Página de eventos inválida.');
    }
    const query = new URLSearchParams({ fields: 'id,name,start_date,cancelled', published: 'all', sort: 'desc', page_size: '50' });
    if (cursor) query.set('cursor', cursor);
    const options = { headers: { s_token: token }, redirect: 'error', signal: AbortSignal.timeout(10_000) };
    const response = await fetchJson(`${API}?${query}`, options, fetchImpl);
    if (!Array.isArray(response.data)) throw new HttpError(502, 'O Sympla retornou uma lista de eventos inválida.');
    const eventos = response.data
      .filter((event) => typeof event?.id === 'string' && EVENT_ID.test(event.id) && typeof event.name === 'string' && event.cancelled !== 1)
      .map((event) => ({ id: event.id, nome: event.name, data: typeof event.start_date === 'string' ? event.start_date : null }));
    res.set('Cache-Control', 'no-store').json({ eventos, cursor: response.pagination?.next_cursor || null });
  };
}

async function loadEvent(eventId, token, fetchImpl) {
  const options = { headers: { s_token: token }, redirect: 'error', signal: AbortSignal.timeout(15_000) };
  const eventUrl = `${API}/${encodeURIComponent(eventId)}`;
  const event = await fetchJson(`${eventUrl}?fields=id,name`, options, fetchImpl);
  if (typeof event.data?.name !== 'string') throw new HttpError(502, 'O Sympla retornou um evento inválido.');

  const participants = new Map();
  const cursors = new Set();
  let cursor;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const query = new URLSearchParams({ page_size: String(PAGE_SIZE), fields: 'id,email,checkin', cancelled_filter: 'none' });
    if (cursor) query.set('cursor', cursor);
    const result = await fetchJson(`${eventUrl}/participants?${query}`, options, fetchImpl);
    if (!Array.isArray(result.data)) throw new HttpError(502, 'O Sympla retornou uma lista de participantes inválida.');
    for (const participant of result.data) {
      if (typeof participant?.id !== 'string' || !participant.id) {
        throw new HttpError(502, 'O Sympla retornou uma inscrição sem identificador.');
      }
      participants.set(participant.id, participant);
    }
    cursor = result.pagination?.next_cursor;
    if (!cursor) return { name: event.data.name, participants: [...participants.values()] };
    if (typeof cursor !== 'string' || cursors.has(cursor)) throw new HttpError(502, 'A paginação do Sympla retornou uma página inválida.');
    cursors.add(cursor);
  }
  throw new HttpError(502, 'Há participantes demais para concluir a consulta ao Sympla em uma única importação.');
}

export function createSymplaHandler({ pool, token, fetchImpl = fetch }) {
  return async (req, res) => {
    requireSympla(req.user, token);
    const { id } = req.params;
    const { eventId } = req.query;
    if (!ID.test(id) || typeof eventId !== 'string' || !EVENT_ID.test(eventId)) {
      throw new HttpError(400, 'Informe um identificador de evento válido do Sympla.');
    }
    const [[row]] = await pool.execute('SELECT ciclo_id, trilhas FROM workshops WHERE id = ?', [id]);
    if (!row) throw new HttpError(404, 'Workshop não encontrado.');
    const { cicloId, trilhas } = fromRow(row, RESOURCES.workshops);
    if (!Array.isArray(trilhas) || !trilhas.length) throw new HttpError(409, 'Associe uma trilha ao workshop antes de importar.');
    const [founders] = await pool.query(
      `SELECT f.startup_id, f.email FROM founders f
       JOIN startups s ON s.id = f.startup_id
       WHERE s.ciclo_id = ? AND s.trilha IN (?) AND s.descontinuada = FALSE AND f.email IS NOT NULL`,
      [cicloId, trilhas],
    );
    const event = await loadEvent(eventId, token, fetchImpl);
    res.set('Cache-Control', 'no-store').json({ evento: event.name, ...suggestAttendance(event.participants, founders) });
  };
}
