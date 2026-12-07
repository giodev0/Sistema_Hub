// Validação dos dados recebidos, com as mesmas restrições do db/schema.sql.
// Campos desconhecidos são ignorados (o frontend envia campos auxiliares); '' equivale a vazio (null).
import { HttpError } from './errors.js';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const ID = /^[\w-]{1,40}$/;

const validDate = (v) => DATE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);

// Cada tipo devolve uma mensagem de erro ou undefined.
export const t = {
  str: (max) => ({ check: (v) => (typeof v !== 'string' ? 'deve ser texto' : v.length > max ? `deve ter no máximo ${max} caracteres` : undefined) }),
  text: () => ({ check: (v) => (typeof v !== 'string' ? 'deve ser texto' : v.length > 65535 ? 'é longo demais' : undefined) }),
  id: () => ({ check: (v) => (typeof v === 'string' && ID.test(v) ? undefined : 'deve ser um identificador válido') }),
  oneOf: (values) => ({ check: (v) => (values.includes(v) ? undefined : `deve ser um destes valores: ${values.join(', ')}`) }),
  date: () => ({ check: (v) => (typeof v === 'string' && validDate(v) ? undefined : 'deve ser uma data no formato AAAA-MM-DD') }),
  datetime: () => ({ check: (v) => (typeof v === 'string' && DATETIME.test(v) && !Number.isNaN(Date.parse(v.replace(' ', 'T'))) ? undefined : 'deve ser data e hora válidas') }),
  time: () => ({ check: (v) => (typeof v === 'string' && TIME.test(v) ? undefined : 'deve ser um horário HH:MM') }),
  bool: () => ({ check: (v) => (typeof v === 'boolean' || v === 0 || v === 1 ? undefined : 'deve ser verdadeiro ou falso') }),
  int: (min = -2147483648, max = 2147483647) => ({ check: (v) => (Number.isInteger(v) && v >= min && v <= max ? undefined : 'deve ser um número inteiro') }),
  email: (max = 160) => ({ check: (v) => (typeof v !== 'string' || !EMAIL.test(v) ? 'deve ser um e-mail válido' : v.length > max ? 'é longo demais' : undefined) }),
  // Links: só http(s), para nenhum "javascript:" chegar aos href do frontend.
  url: (max = 500) => ({ check: (v) => (typeof v !== 'string' || !/^https?:\/\/[^\s]+$/i.test(v) ? 'deve ser um link http(s) válido' : v.length > max ? 'é longo demais' : undefined) }),
  // Fotos e logos: imagem em data URL ou link http(s).
  image: () => ({ check: (v) => (typeof v === 'string' && (/^data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,/i.test(v) || /^https?:\/\//i.test(v)) ? undefined : 'deve ser uma imagem válida') }),
  object: () => ({ check: (v) => (v && typeof v === 'object' && !Array.isArray(v) ? undefined : 'deve ser um objeto') }),
  list: (item) => ({ check: (v) => (!Array.isArray(v) ? 'deve ser uma lista' : item && v.some((x) => item.check(x)) ? `contém item inválido (${item.check(v.find((x) => item.check(x)))})` : undefined) }),
};

const isEmpty = (v) => v === undefined || v === null || v === '';

/**
 * Valida body conforme cfg.fields ({ campo: tipo }) e cfg.required.
 * partial = true (PATCH): só os campos enviados são conferidos, mas obrigatórios não podem ser apagados.
 */
export function validate(body, cfg, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Envie um objeto JSON.');
  const errors = [];
  const required = new Set(cfg.required || []);
  for (const [field, type] of Object.entries(cfg.fields)) {
    const present = field in body;
    const value = body[field];
    if (isEmpty(value)) {
      if (required.has(field) && (!partial || present)) errors.push(`O campo "${field}" é obrigatório.`);
      continue;
    }
    const problem = type.check(value);
    if (problem) errors.push(`O campo "${field}" ${problem}.`);
  }
  if (errors.length) throw new HttpError(400, errors.join(' '));
}
