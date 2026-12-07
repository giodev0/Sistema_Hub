// Erros com status HTTP e tradução dos erros do MySQL/Express para mensagens claras.
// O frontend mostra o corpo da resposta como texto, por isso as mensagens são texto simples em português.
import { logger } from './logger.js';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const DB_UNAVAILABLE = new Set([
  'ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'EHOSTUNREACH', 'ECONNRESET', 'EPIPE',
  'PROTOCOL_CONNECTION_LOST', 'PROTOCOL_SEQUENCE_TIMEOUT', 'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR', 'ER_CON_COUNT_ERROR', 'ER_TOO_MANY_USER_CONNECTIONS', 'ER_SERVER_SHUTDOWN',
  'ER_LOCK_WAIT_TIMEOUT', 'ER_LOCK_DEADLOCK',
]);

const INVALID_DATA = new Set([
  'ER_DATA_TOO_LONG', 'ER_BAD_NULL_ERROR', 'ER_NO_DEFAULT_FOR_FIELD', 'ER_TRUNCATED_WRONG_VALUE',
  'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD', 'ER_WARN_DATA_OUT_OF_RANGE', 'WARN_DATA_TRUNCATED',
  'ER_INVALID_JSON_TEXT', 'ER_CHECK_CONSTRAINT_VIOLATED', 'ER_WRONG_VALUE',
]);

/** Converte qualquer erro em { status, message } sem expor detalhes internos ao cliente. */
export function toHttp(err) {
  if (err instanceof HttpError) return { status: err.status, message: err.message };
  if (err.type === 'entity.parse.failed') return { status: 400, message: 'Corpo da requisição não é um JSON válido.' };
  if (err.type === 'entity.too.large') return { status: 413, message: 'Arquivo ou dados grandes demais (limite de 2 MB por envio).' };
  if (err.code === 'ER_DUP_ENTRY') return { status: 409, message: 'Já existe um registro com esses dados.' };
  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW') {
    return { status: 400, message: 'Referência inválida: o registro relacionado não existe.' };
  }
  if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
    return { status: 409, message: 'Não é possível excluir: existem outros registros vinculados a este.' };
  }
  if (INVALID_DATA.has(err.code)) return { status: 400, message: 'Dados inválidos para o banco de dados.' };
  if (DB_UNAVAILABLE.has(err.code) || err.code === 'ER_NO_SUCH_TABLE') {
    return { status: 503, message: 'Banco de dados indisponível no momento. Tente novamente em instantes.' };
  }
  return { status: 500, message: 'Erro interno.' };
}

export function errorHandler(err, req, res, _next) {
  const { status, message } = toHttp(err);
  const fields = { requestId: req.id, method: req.method, path: req.originalUrl, status, code: err.code };
  if (status >= 500) logger.error(err.message, { ...fields, stack: err.stack });
  else logger.warn(message, fields);
  if (res.headersSent) return;
  res.status(status).type('text/plain').send(status === 500 ? `${message} Código: ${req.id}` : message);
}
