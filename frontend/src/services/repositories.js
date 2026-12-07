// As páginas usam a mesma interface para os dados locais e para a API.
import { API_URL, DATA_SOURCE } from '../config/env';
import { uid } from '../utils/format';
import { buildSeed } from './seed';
import { getIdToken } from './firebase';

export const COLLECTIONS = [
  'users', 'ciclos', 'marcos', 'startups', 'founders', 'checkpoints', 'irls', 'okrs',
  'mentors', 'mentorias', 'workshops', 'documents', 'ocorrencias', 'audit', 'settings',
];

const PREFIX = 'unifor-hub:v1:';
const memory = {}; // fallback quando o localStorage estiver indisponível

function readLocal(name) {
  try {
    const raw = localStorage.getItem(PREFIX + name);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return memory[name] ?? null;
  }
}

function writeLocal(name, data) {
  memory[name] = data;
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(data));
  } catch {
    /* armazenamento cheio ou bloqueado: mantém em memória */
  }
}

function getDemoCoordinatorEmails() {
  const enabled = import.meta.env.DEV || import.meta.env.VITE_LOCAL_DEMO === 'true';
  if (!enabled) return [];

  const configuredEmails = import.meta.env.VITE_LOCAL_COORDINATOR_EMAILS
    || import.meta.env.VITE_LOCAL_COORDINATOR_EMAIL
    || '';
  const emails = configuredEmails.split(',').map((email) => email.trim().toLowerCase());
  return [...new Set(emails.filter(Boolean))];
}

// Esses perfis existem apenas na demonstração; o login continua sendo feito pelo Firebase.
function ensureDemoCoordinators() {
  for (const email of getDemoCoordinatorEmails()) {
    const users = readLocal('users') || [];
    const alreadyRegistered = users.some((user) => user.email.toLowerCase() === email);
    if (alreadyRegistered) continue;

    const coordinator = {
      id: uid('usr'),
      nome: email.split('@')[0],
      email,
      perfil: 'coordenador',
      trilhas: ['pre_aceleracao', 'aceleracao', 'incubacao'],
      status: 'ativo',
      ultimoAcesso: null,
      criadoEm: new Date().toISOString(),
    };
    writeLocal('users', [...users, coordinator]);
  }
}

function ensureSeed() {
  if (!readLocal('__seeded')) {
    const seed = buildSeed();
    COLLECTIONS.forEach((collection) => writeLocal(collection, seed[collection] || []));
    writeLocal('__seeded', true);
  }
  ensureDemoCoordinators();
}

const localAdapter = {
  async list(name) {
    ensureSeed();
    return readLocal(name) || [];
  },
  async create(name, item) {
    const all = readLocal(name) || [];
    const record = { ...item, id: item.id || uid(name.slice(0, 3)), criadoEm: item.criadoEm || new Date().toISOString() };
    writeLocal(name, [...all, record]);
    return record;
  },
  async update(name, id, patch) {
    const all = readLocal(name) || [];
    let updated = null;
    const records = all.map((record) => {
      if (record.id !== id) return record;
      updated = { ...record, ...patch, id };
      return updated;
    });
    writeLocal(name, records);
    if (!updated) throw new Error('Registro não encontrado');
    return updated;
  },
  async remove(name, id) {
    writeLocal(name, (readLocal(name) || []).filter((r) => r.id !== id));
  },
  async reset() {
    COLLECTIONS.forEach((c) => {
      try { localStorage.removeItem(PREFIX + c); } catch { /* ignore */ }
      delete memory[c];
    });
    try { localStorage.removeItem(PREFIX + '__seeded'); } catch { /* ignore */ }
    delete memory.__seeded;
  },
};

async function http(method, path, body) {
  const token = await getIdToken();
  const response = await fetch(`${API_URL}/api/${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const message = await response.text().catch(() => '');
    throw new Error(message || `Erro ${response.status} na API`);
  }
  if (response.status === 204) return null;
  return response.json();
}

const httpAdapter = {
  list: (name) => http('GET', name),
  create: (name, item) => http('POST', name, item),
  update: (name, id, patch) => http('PATCH', `${name}/${id}`, patch),
  remove: (name, id) => http('DELETE', `${name}/${id}`),
  async reset() {
    throw new Error('Restaurar dados de demonstração só existe no modo local.');
  },
};

export const dataAdapter = DATA_SOURCE === 'http' ? httpAdapter : localAdapter;

export function listDriveFiles(pageToken) {
  const query = pageToken ? `?${new URLSearchParams({ pageToken })}` : '';
  return http('GET', `drive/files${query}`);
}

export function previewSymplaAttendance(workshopId, eventId) {
  const query = new URLSearchParams({ eventId });
  return http('GET', `workshops/${encodeURIComponent(workshopId)}/sympla?${query}`);
}

export function listSymplaEvents(cursor) {
  const query = cursor ? `?${new URLSearchParams({ cursor })}` : '';
  return http('GET', `sympla/events${query}`);
}

export function syncCheckpointCalendar(id) {
  return http('POST', `checkpoints/${encodeURIComponent(id)}/calendar`);
}
