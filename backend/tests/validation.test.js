import test from 'node:test';
import assert from 'node:assert/strict';
import { RESOURCES } from '../src/resources.js';
import { validate } from '../src/validation.js';

const startup = {
  cicloId: 'c1', nome: 'Acme', segmento: 'SaaS', trilha: 'aceleracao', residencia: 'residente', dataEntrada: '2026-03-01',
};

test('aceita um cadastro completo e ignora campos desconhecidos', () => {
  assert.doesNotThrow(() => validate({ ...startup, founderNome: 'x', cnpj: '' }, RESOURCES.startups));
});

test('lista todos os obrigatórios que faltam', () => {
  assert.throws(() => validate({ nome: 'Acme' }, RESOURCES.startups), (e) => e.status === 400 && /cicloId/.test(e.message) && /trilha/.test(e.message));
});

test('PATCH confere só o que foi enviado, mas não deixa apagar obrigatório', () => {
  assert.doesNotThrow(() => validate({ descricao: 'nova' }, RESOURCES.startups, { partial: true }));
  assert.throws(() => validate({ nome: '' }, RESOURCES.startups, { partial: true }), /nome/);
});

test('recusa valores fora do domínio', () => {
  const casos = [
    [{ ...startup, trilha: 'outra' }, /trilha/],
    [{ ...startup, dataEntrada: '2026-02-30' }, /dataEntrada/],
    [{ ...startup, driveFolderUrl: 'javascript:alert(1)' }, /driveFolderUrl/],
    [{ ...startup, nome: 'x'.repeat(121) }, /nome/],
    [{ ...startup, logo: '<svg onload=alert(1)>' }, /logo/],
  ];
  for (const [body, campo] of casos) assert.throws(() => validate(body, RESOURCES.startups), campo);
});

test('valida notas de IRL e horários', () => {
  const irl = { startupId: 's1', semestre: '2026.2', data: '2026-10-01', scores: { mercado: 11 } };
  assert.throws(() => validate(irl, RESOURCES.irls), /scores/);
  assert.throws(() => validate({ startupId: 's', data: '2026-10-01', hora: '25:00', formato: 'Presencial' }, RESOURCES.checkpoints), /hora/);
});

test('recusa corpo que não é objeto', () => {
  assert.throws(() => validate([], RESOURCES.users), (e) => e.status === 400);
});
