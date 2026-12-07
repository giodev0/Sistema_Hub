import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSymplaEventsHandler, createSymplaHandler } from '../src/sympla.js';

test('a consulta da Sympla exige coordenador e configuração', async () => {
  const handler = createSymplaHandler({});
  await assert.rejects(() => handler({ user: { perfil: 'analista' } }), { status: 403 });
  await assert.rejects(() => handler({ user: { perfil: 'coordenador' } }), { status: 503 });
});

test('lista os eventos da conta organizadora sem incluir os cancelados', async () => {
  const handler = createSymplaEventsHandler({
    token: 'token-de-teste',
    async fetchImpl(url) {
      const request = new URL(url);
      assert.equal(request.pathname, '/public/v1.6.0/events');
      assert.equal(request.searchParams.get('published'), 'all');
      assert.equal(request.searchParams.get('cursor'), 'página-2');
      return Response.json({
        data: [{ id: 'abc123', name: 'Workshop de teste', start_date: '2026-12-01' }, { id: 'def456', name: 'Cancelado', cancelled: 1 }],
        pagination: { next_cursor: 'página-3' },
      });
    },
  });
  let result;
  const res = { set() { return this; }, json(data) { result = data; } };
  await handler({ user: { perfil: 'coordenador' }, query: { cursor: 'página-2' } }, res);
  assert.deepEqual(result, { eventos: [{ id: 'abc123', nome: 'Workshop de teste', data: '2026-12-01' }], cursor: 'página-3' });
});

test('cruza as páginas da Sympla com as startups do workshop sem retornar dados pessoais', async () => {
  const requests = [];
  const found = [
    { email: 'founder@example.org', startup_id: 'startup-1' },
    { email: 'ambiguous@example.org', startup_id: 'startup-2' },
    { email: 'ambiguous@example.org', startup_id: 'startup-3' },
  ];
  const handler = createSymplaHandler({
    token: 'token-de-teste',
    pool: {
      async execute(_sql, params) {
        assert.deepEqual(params, ['workshop-1']);
        return [[{ ciclo_id: 'ciclo-1', trilhas: '["incubacao"]' }]];
      },
      async query(_sql, params) {
        assert.deepEqual(params, ['ciclo-1', ['incubacao']]);
        return [found];
      },
    },
    async fetchImpl(url, options) {
      requests.push(new URL(url));
      assert.equal(options.headers.s_token, 'token-de-teste');
      assert.equal(options.redirect, 'error');
      if (requests.length === 1) return Response.json({ data: { name: 'Workshop de teste' } });
      if (requests.length === 2) {
        return Response.json({
          data: [
            { id: 'p1', email: ' Founder@Example.ORG ', checkin: { check_in: true } },
            { id: 'p2', email: 'ambiguous@example.org', checkin: { check_in: true } },
          ],
          pagination: { next_cursor: 'página seguinte' },
        });
      }
      return Response.json({
        data: [
          { id: 'p1', email: 'founder@example.org', checkin: { check_in: true } },
          { id: 'p3', email: 'founder@example.org' },
          { id: 'p4', email: 'unknown@example.org', checkin: { check_in: true } },
        ],
      });
    },
  });
  let result;
  const res = { set() { return this; }, json(data) { result = data; } };
  await handler({ user: { perfil: 'coordenador' }, params: { id: 'workshop-1' }, query: { eventId: 'abc123' } }, res);
  assert.equal(requests[1].searchParams.get('cancelled_filter'), 'none');
  assert.equal(requests[2].searchParams.get('cursor'), 'página seguinte');
  assert.deepEqual(result, {
    evento: 'Workshop de teste', inscritos: ['startup-1'], presencas: ['startup-1'],
    total: 4, semCorrespondencia: 1, ambiguos: 1,
  });
});
