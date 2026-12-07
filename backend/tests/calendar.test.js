import assert from 'node:assert/strict';
import { test } from 'node:test';
import { removeCalendarEvent, saveCalendarEvent } from '../src/calendar.js';

test('reagendamento atualiza o mesmo evento e preserva o horário de Fortaleza', async () => {
  const requests = [];
  const client = {
    async request(options) {
      requests.push(options);
      if (requests.length === 1) throw { response: { status: 404 } };
    },
  };
  const checkpoint = { id: 'checkpoint-1', startup_nome: 'Startup teste', data: '2026-11-25', hora: '23:45:00', formato: 'Presencial' };
  await saveCalendarEvent(client, 'agenda@group.calendar.google.com', checkpoint);
  await saveCalendarEvent(client, 'agenda@group.calendar.google.com', { ...checkpoint, data: '2026-11-26', hora: '09:15:00' });

  const [first, created, rescheduled] = requests;
  assert.deepEqual(requests.map(({ method }) => method), ['PATCH', 'POST', 'PATCH']);
  assert.equal(first.url, rescheduled.url);
  assert.equal(first.url, `${created.url}/${created.data.id}`);
  assert.match(created.data.id, /^[0-9a-f]{64}$/);
  assert.deepEqual(created.data.end, { dateTime: '2026-11-26T00:20:00', timeZone: 'America/Fortaleza' });
  assert.deepEqual(rescheduled.data.start, { dateTime: '2026-11-26T09:15:00', timeZone: 'America/Fortaleza' });
  assert.equal(created.data.attendees, undefined);
});

test('uma criação concorrente reaproveita o evento existente', async () => {
  const statuses = [404, 409, 200];
  const methods = [];
  const client = {
    async request({ method }) {
      methods.push(method);
      const status = statuses.shift();
      if (status >= 400) throw { response: { status } };
    },
  };
  await saveCalendarEvent(client, 'agenda', { id: 'checkpoint-2', data: '2026-11-25', hora: '10:00' });
  assert.deepEqual(methods, ['PATCH', 'POST', 'PATCH']);
});

test('desmarcar usa o mesmo evento e tolera uma remoção já realizada', async () => {
  const requests = [];
  const client = {
    async request(options) {
      requests.push(options);
      if (options.method === 'DELETE') throw { response: { status: 410 } };
    },
  };
  const checkpoint = { id: 'checkpoint-3', data: '2026-11-25', hora: '10:00' };
  await saveCalendarEvent(client, 'agenda', checkpoint);
  await removeCalendarEvent(client, 'agenda', checkpoint.id);
  assert.equal(requests[1].url, requests[0].url);
  assert.equal(requests[1].method, 'DELETE');
  assert.equal(requests[1].params.sendUpdates, 'none');
  await assert.rejects(
    removeCalendarEvent({ async request() { throw new Error('indisponível'); } }, 'agenda', checkpoint.id),
    /indisponível/,
  );
});
