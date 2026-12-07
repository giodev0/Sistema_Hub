import test from 'node:test';
import assert from 'node:assert/strict';
import { fromRow, toRow } from '../src/rowMapper.js';

const fields = (...names) => Object.fromEntries(names.map((n) => [n, {}]));

test('converte JSON e booleanos recebidos do MySQL', () => {
  const record = fromRow({ startup_id: 'startup', presenca_aberta: 1, arquivado: 0, trilhas: '["incubacao"]' }, { json: ['trilhas'] });
  assert.deepEqual(record, { startupId: 'startup', presencaAberta: true, arquivado: false, trilhas: ['incubacao'] });
});

test('aceita JSON já interpretado pelo driver', () => {
  const scores = { mercado: 7 };
  assert.deepEqual(fromRow({ scores }, { json: ['scores'] }), { scores });
});

test('JSON corrompido vira null em vez de derrubar a listagem', () => {
  assert.deepEqual(fromRow({ krs: '{quebrado' }, { json: ['krs'] }), { krs: null });
});

test('DATETIME volta como ISO em UTC e DATE fica como está', () => {
  assert.deepEqual(
    fromRow({ atualizado_em: '2026-10-29 12:30:45', data: '2026-10-29' }, {}),
    { atualizadoEm: '2026-10-29T12:30:45.000Z', data: '2026-10-29' },
  );
});

test('converte somente os campos permitidos e grava data/hora em UTC', () => {
  const row = toRow({
    startupId: 'startup', data: '2026-10-29T12:30:45.000Z', nome: '',
    scores: { mercado: 7 }, campoExtra: 'não salvar',
  }, { fields: fields('startupId', 'data', 'nome', 'scores'), json: ['scores'] });
  assert.deepEqual(row, {
    startup_id: 'startup', data: '2026-10-29 12:30:45', nome: null, scores: '{"mercado":7}',
  });
});

test('data/hora com fuso é convertida para UTC', () => {
  assert.deepEqual(toRow({ data: '2026-10-29T09:30:00-03:00' }, { fields: fields('data') }), { data: '2026-10-29 12:30:00' });
});

test('preserva nulo em campos JSON e não preenche campos ausentes no PATCH', () => {
  assert.deepEqual(toRow({ scores: null }, { fields: fields('nome', 'scores'), json: ['scores'] }), { scores: null });
});
