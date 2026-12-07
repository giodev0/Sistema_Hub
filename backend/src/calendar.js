import { createHash } from 'node:crypto';
import { JWT } from 'google-auth-library';
import { withTransaction } from './db.js';
import { HttpError } from './errors.js';
import { assertCanWrite } from './permissions.js';
import { RESOURCES } from './resources.js';
import { ID } from './validation.js';

const TIME_ZONE = 'America/Fortaleza';
const SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const DURATION_MS = 35 * 60_000;

function eventId(checkpointId) {
  // O ID é estável e usa apenas caracteres aceitos pela API do Google.
  return createHash('sha256').update(`unifor-hub:checkpoint:${checkpointId}`).digest('hex');
}

function eventsUrl(calendarId) {
  return `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`;
}

export async function saveCalendarEvent(client, calendarId, checkpoint) {
  const id = eventId(checkpoint.id);
  const start = `${checkpoint.data}T${checkpoint.hora.slice(0, 5)}:00`;
  const end = new Date(Date.parse(`${start}Z`) + DURATION_MS).toISOString().slice(0, 19);
  const data = {
    summary: `Checkpoint | ${checkpoint.startup_nome}`,
    location: checkpoint.formato,
    start: { dateTime: start, timeZone: TIME_ZONE },
    end: { dateTime: end, timeZone: TIME_ZONE },
  };
  const url = eventsUrl(calendarId);
  const options = { timeout: 5000, retry: false, params: { sendUpdates: 'none', fields: 'id' } };
  const patch = () => client.request({ ...options, method: 'PATCH', url: `${url}/${id}`, data });

  try {
    await patch();
  } catch (error) {
    if (error.response?.status !== 404) throw error;
    try {
      await client.request({ ...options, method: 'POST', url, data: { ...data, id } });
    } catch (insertError) {
      if (insertError.response?.status !== 409) throw insertError;
      await patch();
    }
  }
}

export async function removeCalendarEvent(client, calendarId, checkpointId) {
  try {
    await client.request({
      method: 'DELETE',
      url: `${eventsUrl(calendarId)}/${eventId(checkpointId)}`,
      params: { sendUpdates: 'none' },
      timeout: 5000,
      retry: false,
    });
  } catch (error) {
    if (![404, 410].includes(error.response?.status)) throw error;
  }
}

export function createCheckpointCalendar({ pool, calendarId, credentials }) {
  let client;
  function getClient() {
    if (!calendarId || !credentials) throw new HttpError(503, 'A agenda do Hub ainda precisa ser configurada.');
    if (!client) {
      try {
        const { client_email: email, private_key: key } = JSON.parse(credentials);
        if (!email || !key) throw new Error();
        client = new JWT({ email, key, scopes: [SCOPE] });
      } catch {
        throw new HttpError(503, 'A agenda do Hub ainda precisa ser configurada.');
      }
    }
    return client;
  }

  async function remove(id) {
    if (!calendarId) return;
    const agenda = getClient();
    try {
      await removeCalendarEvent(agenda, calendarId, id);
    } catch {
      throw new HttpError(502, 'Não foi possível desmarcar na Agenda do Hub. Tente novamente.');
    }
  }

  async function sync(req, res) {
    const { id } = req.params;
    if (!ID.test(id)) throw new HttpError(400, 'Identificador inválido.');
    const agenda = getClient();

    // Serializa alterações, cancelamentos e sincronizações do mesmo checkpoint.
    await withTransaction(pool, async (conn) => {
      const [[checkpoint]] = await conn.execute(
        `SELECT id, startup_id, data, hora, status, formato,
                (SELECT nome FROM startups WHERE id = checkpoints.startup_id) AS startup_nome
         FROM checkpoints WHERE id = ? FOR UPDATE`,
        [id],
      );
      if (!checkpoint) throw new HttpError(404, 'Checkpoint não encontrado.');
      await assertCanWrite(conn, req.user, 'checkpoints', RESOURCES.checkpoints, { before: { startupId: checkpoint.startup_id } });
      if (checkpoint.status !== 'agendado') throw new HttpError(409, 'Somente checkpoints agendados podem ir para a Agenda.');
      try {
        await saveCalendarEvent(agenda, calendarId, checkpoint);
      } catch {
        throw new HttpError(502, 'Não foi possível sincronizar com a Agenda do Hub. Tente novamente.');
      }
    });
    res.sendStatus(204);
  }

  return { sync, remove };
}
