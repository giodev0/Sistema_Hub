import { toCamel, toSnake } from './resources.js';

const BOOLEAN_COLUMNS = new Set(['atual', 'descontinuada', 'arquivado', 'presenca_aberta']);
const DATETIME_TEXT = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

function parseJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null; // um valor corrompido não pode derrubar a listagem inteira
  }
}

// A API usa camelCase; as colunas do MySQL usam snake_case.
export function fromRow(row, config) {
  const record = {};
  for (const [column, value] of Object.entries(row)) {
    const field = toCamel(column);
    if (config.json?.includes(field) && typeof value === 'string') {
      record[field] = parseJson(value);
    } else if (BOOLEAN_COLUMNS.has(column)) {
      record[field] = Boolean(value);
    } else if (typeof value === 'string' && DATETIME_TEXT.test(value)) {
      // DATETIME é gravado em UTC; devolve ISO com Z para o navegador converter ao fuso local.
      record[field] = `${value.replace(' ', 'T')}.000Z`;
    } else {
      record[field] = value;
    }
  }
  return record;
}

/** Converte data/hora recebida (ISO, com ou sem fuso) para DATETIME em UTC. */
function toUtcDatetime(value) {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasZone ? value : `${value.replace(' ', 'T')}Z`);
  return Number.isNaN(date.getTime()) ? value : date.toISOString().slice(0, 19).replace('T', ' ');
}

export function toRow(body, config) {
  const row = {};
  for (const field of Object.keys(config.fields)) {
    if (!(field in body)) continue;

    let value = body[field];
    if (config.json?.includes(field)) {
      value = value == null || value === '' ? null : JSON.stringify(value);
    } else if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value)) {
      value = toUtcDatetime(value);
    } else if (typeof value === 'boolean') {
      value = value ? 1 : 0;
    }
    row[toSnake(field)] = value === '' ? null : value;
  }
  return row;
}
