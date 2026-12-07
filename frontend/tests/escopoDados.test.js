import test from 'node:test';
import assert from 'node:assert/strict';
import { selecionarCiclo, filtrarDadosVisiveis } from '../src/services/escopoDados.js';

function sampleData() {
  return {
    startups: [
      { id: 'pre', cicloId: 'atual', trilha: 'pre_aceleracao' },
      { id: 'inc', cicloId: 'atual', trilha: 'incubacao' },
      { id: 'antiga', cicloId: 'anterior', trilha: 'pre_aceleracao' },
    ],
    founders: [{ startupId: 'pre' }, { startupId: 'inc' }, { startupId: 'antiga' }],
    checkpoints: [], irls: [], okrs: [], mentorias: [], ocorrencias: [],
    documents: [{ id: 'hub' }, { id: 'doc-pre', startupId: 'pre' }, { id: 'doc-inc', startupId: 'inc' }],
    workshops: [
      { id: 'work-pre', cicloId: 'atual', trilhas: ['pre_aceleracao'] },
      { id: 'work-inc', cicloId: 'atual', trilhas: ['incubacao'] },
      { id: 'work-antigo', cicloId: 'anterior', trilhas: ['pre_aceleracao'] },
    ],
    marcos: [{ cicloId: 'atual' }, { cicloId: 'anterior' }],
    mentors: [], users: [],
  };
}

test('prioriza o ciclo escolhido, depois o atual, depois o primeiro', () => {
  const ciclos = [{ id: 'anterior' }, { id: 'atual', atual: true }];
  assert.equal(selecionarCiclo(ciclos, 'anterior').id, 'anterior');
  assert.equal(selecionarCiclo(ciclos, 'inexistente').id, 'atual');
  assert.equal(selecionarCiclo([{ id: 'primeiro' }]).id, 'primeiro');
  assert.equal(selecionarCiclo([]), null);
});

test('coordenador vê todas as trilhas, mas somente o ciclo selecionado', () => {
  const { scoped } = filtrarDadosVisiveis(sampleData(), { perfil: 'coordenador' }, { id: 'atual' });
  assert.deepEqual(scoped.startups.map((startup) => startup.id), ['pre', 'inc']);
  assert.equal(scoped.founders.length, 2);
  assert.deepEqual(scoped.workshops.map((workshop) => workshop.id), ['work-pre', 'work-inc']);
});

test('analista não recebe registros de outra trilha ou de outro ciclo', () => {
  const { scoped, inScope } = filtrarDadosVisiveis(sampleData(), {
    perfil: 'analista', trilhas: ['pre_aceleracao'],
  }, { id: 'atual' });
  assert.deepEqual(scoped.startups.map((startup) => startup.id), ['pre']);
  assert.deepEqual(scoped.founders, [{ startupId: 'pre' }]);
  assert.deepEqual(scoped.documents.map((document) => document.id), ['hub', 'doc-pre']);
  assert.deepEqual(scoped.workshops.map((workshop) => workshop.id), ['work-pre']);
  assert.equal(inScope('incubacao'), false);
});

test('bolsista sem trilhas vê documentos gerais, sem startups vinculadas', () => {
  const { scoped } = filtrarDadosVisiveis(sampleData(), { perfil: 'bolsista', trilhas: [] }, { id: 'atual' });
  assert.deepEqual(scoped.startups, []);
  assert.deepEqual(scoped.documents, [{ id: 'hub' }]);
  assert.deepEqual(scoped.workshops, []);
});

test('sem ciclo selecionado, mantém os registros das trilhas permitidas de todos os ciclos', () => {
  const db = sampleData();
  const original = structuredClone(db);
  const { scoped } = filtrarDadosVisiveis(db, { perfil: 'analista', trilhas: ['pre_aceleracao'] }, null);
  assert.deepEqual(scoped.startups.map((startup) => startup.id), ['pre', 'antiga']);
  assert.deepEqual(db, original);
});
