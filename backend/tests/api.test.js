// Testes de integração: API Express real + MySQL 8.4 real (temporário).
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db.js';
import { fakeVerifyToken, startTestApi } from './helpers.js';

let ctx;
let api;
const ids = {};

before(async () => {
  ctx = await startTestApi();
  api = ctx.api;

  // Base comum: um ciclo e uma startup por trilha.
  const ciclo = await api('POST', '/api/ciclos', { body: { nome: '2026-2027', inicio: '2026-02-01', fim: '2027-01-31', atual: true } });
  assert.equal(ciclo.status, 201, ciclo.data);
  ids.ciclo = ciclo.data.id;
  for (const trilha of ['aceleracao', 'incubacao']) {
    const r = await api('POST', '/api/startups', {
      body: { cicloId: ids.ciclo, nome: `Startup ${trilha}`, segmento: 'SaaS', trilha, residencia: 'residente', dataEntrada: '2026-03-01' },
    });
    assert.equal(r.status, 201, r.data);
    ids[trilha] = r.data.id;
  }
});

after(async () => { await ctx?.stop(); });

describe('saúde e rotas', () => {
  test('/health confere o banco', async () => {
    const r = await api('GET', '/health', { as: null });
    assert.deepEqual([r.status, r.data], [200, { ok: true, db: 'ok' }]);
  });

  test('rota e recurso inexistentes respondem 404', async () => {
    assert.equal((await api('GET', '/nada')).status, 404);
    assert.equal((await api('GET', '/api/nada')).status, 404);
    assert.equal((await api('GET', '/api/__proto__')).status, 404);
  });

  test('JSON malformado responde 400 e não 500', async () => {
    const r = await api('POST', '/api/mentors', { raw: '{"nome": ' });
    assert.equal(r.status, 400);
    assert.match(r.data, /JSON/);
  });

  test('id com caracteres inválidos responde 400', async () => {
    assert.equal((await api('PATCH', '/api/mentors/a%20b', { body: { nome: 'x' } })).status, 400);
  });

  test('cabeçalhos de segurança e id da requisição', async () => {
    const r = await api('GET', '/health', { as: null });
    assert.ok(r.headers.get('x-request-id'));
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  });
});

describe('autenticação', () => {
  const casos = [
    ['sem token', { as: null }, 401],
    ['token expirado', { token: 'expired' }, 401],
    ['token inválido', { token: 'lixo' }, 401],
    ['domínio externo', { token: 'ok:alguem@gmail.com' }, 403],
    ['e-mail não verificado', { token: 'unverified:coord@edu.unifor.br' }, 403],
    ['sem perfil no Hub', { token: 'ok:novo@edu.unifor.br' }, 403],
    ['usuário inativo', { as: 'ina' }, 403],
    ['Firebase fora do ar', { token: 'firebase-down' }, 503],
  ];
  for (const [nome, opts, status] of casos) {
    test(`${nome} → ${status}`, async () => {
      const r = await api('GET', '/api/startups', opts);
      assert.equal(r.status, status, r.data);
      assert.equal(typeof r.data, 'string'); // o frontend mostra o texto da resposta
    });
  }

  test('aceita cadastro, edição e login com @unifor.br sem aceitar domínio parecido', async () => {
    const body = { nome: 'Docente', email: 'Docente@UNIFOR.BR', perfil: 'analista', trilhas: ['incubacao'], status: 'ativo' };
    const criado = await api('POST', '/api/users', { body });
    assert.equal(criado.status, 201, criado.data);
    assert.equal(criado.data.email, 'docente@unifor.br');
    const path = '/api/users/' + criado.data.id;
    assert.equal((await api('GET', '/api/startups', { token: 'ok:docente@unifor.br' })).status, 200);
    assert.equal((await api('PATCH', path, { body: { email: 'docente@unifor.br.exemplo.com' } })).status, 400);
    assert.equal((await api('PATCH', path, { body: { email: 'docente2@unifor.br' } })).status, 200);
    assert.equal((await api('GET', '/api/startups', { token: 'ok:docente2@unifor.br' })).status, 200);
  });

  test('banco fora do ar responde 503 (e não "token inválido")', async () => {
    const pool = createPool({ DB_HOST: '127.0.0.1', DB_PORT: '1', DB_USER: 'x' });
    const app = createApp({ pool, config: { ...ctx.config }, verifyToken: fakeVerifyToken });
    const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const health = await fetch(`${base}/health`);
      assert.equal(health.status, 503);
      const res = await fetch(`${base}/api/startups`, { headers: { Authorization: 'Bearer ok:coord@edu.unifor.br' } });
      assert.equal(res.status, 503);
      assert.match(await res.text(), /Banco de dados indisponível/);
    } finally {
      server.close();
      await pool.end();
    }
  });
});

describe('cadastros do coordenador (fluxo completo)', () => {
  test('cria, lista, edita e exclui em todas as entidades', async () => {
    const s = ids.aceleracao;
    const criar = async (recurso, body) => {
      const r = await api('POST', `/api/${recurso}`, { body });
      assert.equal(r.status, 201, `${recurso}: ${r.data}`);
      return r.data;
    };
    await criar('marcos', { cicloId: ids.ciclo, tipo: 'inicio', titulo: 'Início', data: '2026-02-01', descricao: '' });
    const founder = await criar('founders', { startupId: s, nome: 'Fulana', cpf: '123.456.789-00', cargo: 'Founder', email: '', telefone: '', foto: '' });
    await criar('checkpoints', { startupId: s, data: '2026-04-10', hora: '14:00', formato: 'Google Meet', status: 'agendado', ata: null });
    const irl = await criar('irls', {
      startupId: s, semestre: '2026.1', data: '2026-04-01', scores: { mercado: 7, produto: 6.5, equipe: 8, modeloNegocio: 5, escalabilidade: 4 },
      observacoes: { mercado: 'ok' }, origem: 'manual', autorId: 'u-coord',
    });
    assert.deepEqual(irl.scores.produto, 6.5);
    const okr = await criar('okrs', { startupId: s, semestre: '2026.1', numero: 1, titulo: 'Crescer', krs: [{ id: 'kr1', descricao: 'MRR', progresso: 10 }] });
    const mentor = await criar('mentors', { nome: 'Mentor', email: 'm@x.com', vinculo: 'Professor Unifor', area: 'Vendas', expertises: ['B2B'], foto: '' });
    await criar('mentorias', { mentorId: mentor.id, startupId: s, data: '2026-05-01', hora: '10:00', formato: 'Online', status: 'agendada' });
    await criar('workshops', {
      cicloId: ids.ciclo, tema: 'Pitch', facilitador: 'X', data: '2026-05-02', hora: '18:30', formato: 'online', local: 'Meet',
      trilhas: ['aceleracao', 'incubacao'], inscritos: [], presencas: [], presencaAberta: false,
    });
    const doc = await criar('documents', {
      nome: 'Contrato', startupId: s, tipo: 'contrato', url: 'https://drive.google.com/x', responsavelId: 'u-coord',
      atualizadoEm: new Date().toISOString(), arquivado: false,
    });
    assert.match(doc.atualizadoEm, /Z$/);
    assert.equal(doc.arquivado, false);
    await criar('ocorrencias', { startupId: s, tipo: 'advertencia', motivo: 'Faltas recorrentes', autorId: 'u-coord', data: new Date().toISOString() });
    await criar('users', { nome: 'Novo', email: 'NOVO@edu.unifor.br', perfil: 'bolsista', trilhas: ['aceleracao'], ultimoAcesso: null });

    const users = (await api('GET', '/api/users')).data;
    assert.ok(users.some((u) => u.email === 'novo@edu.unifor.br'), 'e-mail normalizado');

    const editado = await api('PATCH', `/api/okrs/${okr.id}`, { body: { status: 'atencao', krs: [{ id: 'kr1', descricao: 'MRR', progresso: 60 }] } });
    assert.equal(editado.status, 200);
    assert.equal(editado.data.krs[0].progresso, 60);

    const settings = await api('PATCH', '/api/settings/geral', { body: { hubDriveUrl: 'https://drive.google.com/hub' } });
    assert.equal(settings.data.hubDriveUrl, 'https://drive.google.com/hub');

    assert.equal((await api('DELETE', `/api/founders/${founder.id}`)).status, 204);
    assert.equal((await api('DELETE', `/api/founders/${founder.id}`)).status, 204, 'excluir de novo não é erro');
    assert.equal((await api('PATCH', `/api/founders/${founder.id}`, { body: { nome: 'x' } })).status, 404);

    const [logs] = await ctx.pool.query('SELECT COUNT(*) n FROM audit_api WHERE usuario_id = ?', ['u-coord']);
    assert.ok(logs[0].n >= 14, 'toda gravação fica em audit_api');
  });

  test('dados inválidos respondem 400 com o motivo', async () => {
    const r = await api('POST', '/api/startups', { body: { nome: 'Sem campos' } });
    assert.equal(r.status, 400);
    assert.match(r.data, /cicloId/);
    const url = await api('PATCH', `/api/startups/${ids.aceleracao}`, { body: { driveFolderUrl: 'javascript:alert(1)' } });
    assert.equal(url.status, 400);
    const email = await api('POST', '/api/users', { body: { nome: 'X', email: 'x@gmail.com', perfil: 'analista', trilhas: [] } });
    assert.equal(email.status, 400);
  });

  test('duplicado responde 409 e referência inexistente 400', async () => {
    const dup = await api('POST', '/api/startups', {
      body: { cicloId: ids.ciclo, nome: 'Startup aceleracao', segmento: 'x', trilha: 'aceleracao', residencia: 'residente', dataEntrada: '2026-03-01' },
    });
    assert.equal(dup.status, 409);
    const ref = await api('POST', '/api/founders', { body: { startupId: 'nao-existe', nome: 'X' } });
    assert.equal(ref.status, 400);
  });

  test('excluir registro com vínculos responde 409', async () => {
    const mentor = await api('POST', '/api/mentors', { body: { nome: 'M2', email: 'm2@x.com', vinculo: 'v', area: 'a', expertises: [] } });
    await api('POST', '/api/mentorias', { body: { mentorId: mentor.data.id, startupId: ids.aceleracao, data: '2026-06-01', hora: '09:00' } });
    assert.equal((await api('DELETE', `/api/mentors/${mentor.data.id}`)).status, 409);
  });

  test('só um ciclo fica marcado como atual', async () => {
    const novo = await api('POST', '/api/ciclos', { body: { nome: '2027-2028', inicio: '2027-02-01', fim: '2028-01-31', atual: true } });
    const ciclos = (await api('GET', '/api/ciclos')).data;
    assert.deepEqual(ciclos.filter((c) => c.atual).map((c) => c.id), [novo.data.id]);
    await api('PATCH', `/api/ciclos/${ids.ciclo}`, { body: { atual: true } });
  });

  test('falha no meio da gravação desfaz tudo (transação)', async () => {
    const [[antes]] = await ctx.pool.query('SELECT COUNT(*) n FROM audit_api');
    const r = await api('POST', '/api/founders', { body: { startupId: 'nao-existe', nome: 'X' } });
    assert.equal(r.status, 400);
    const [[depois]] = await ctx.pool.query('SELECT COUNT(*) n FROM audit_api');
    assert.equal(depois.n, antes.n);
  });

  test('documentos não são excluídos, só arquivados', async () => {
    const doc = await api('POST', '/api/documents', {
      body: { nome: 'Ata', tipo: 'ata', url: 'https://drive.google.com/a', atualizadoEm: new Date().toISOString() },
    });
    assert.equal((await api('DELETE', `/api/documents/${doc.data.id}`)).status, 405);
    assert.equal((await api('PATCH', `/api/documents/${doc.data.id}`, { body: { arquivado: true } })).data.arquivado, true);
  });
});

describe('escopo por trilha (analista/bolsista)', () => {
  test('lista só as startups e registros da própria trilha', async () => {
    await api('POST', '/api/founders', { body: { startupId: ids.incubacao, nome: 'Founder Inc' } });
    await api('POST', '/api/mentorias', {
      body: { mentorId: (await api('GET', '/api/mentors')).data[0].id, startupId: ids.incubacao, data: '2026-07-01', hora: '10:00' },
    });
    const startups = (await api('GET', '/api/startups', { as: 'ana' })).data;
    assert.deepEqual(startups.map((s) => s.trilha), ['aceleracao']);
    const founders = (await api('GET', '/api/founders', { as: 'ana' })).data;
    assert.ok(founders.every((f) => f.startupId === ids.aceleracao));
    const mentorias = (await api('GET', '/api/mentorias', { as: 'ana' })).data;
    assert.ok(mentorias.length > 0 && mentorias.every((m) => m.startupId === ids.aceleracao), 'mentorias filtradas');
  });

  test('não cria nem edita fora da trilha', async () => {
    const fora = await api('POST', '/api/founders', { as: 'ana', body: { startupId: ids.incubacao, nome: 'X' } });
    assert.equal(fora.status, 403);
    const startup = await api('POST', '/api/startups', {
      as: 'ana', body: { cicloId: ids.ciclo, nome: 'Outra', segmento: 'x', trilha: 'incubacao', residencia: 'residente', dataEntrada: '2026-03-01' },
    });
    assert.equal(startup.status, 403);
    assert.equal((await api('PATCH', `/api/startups/${ids.incubacao}`, { as: 'ana', body: { descricao: 'x' } })).status, 403);
  });

  test('não "puxa" registro de outra trilha nem empurra o seu para fora', async () => {
    const [[f]] = await ctx.pool.query('SELECT id FROM founders WHERE startup_id = ? LIMIT 1', [ids.incubacao]);
    const puxar = await api('PATCH', `/api/founders/${f.id}`, { as: 'ana', body: { startupId: ids.aceleracao } });
    assert.equal(puxar.status, 403);
    const empurrar = await api('PATCH', `/api/startups/${ids.aceleracao}`, { as: 'ana', body: { trilha: 'incubacao' } });
    assert.equal(empurrar.status, 403);
  });

  test('opera normalmente na própria trilha', async () => {
    const r = await api('POST', '/api/checkpoints', { as: 'ana', body: { startupId: ids.aceleracao, data: '2026-08-01', hora: '15:00', formato: 'Presencial' } });
    assert.equal(r.status, 201, r.data);
    const ata = await api('PATCH', `/api/checkpoints/${r.data.id}`, { as: 'ana', body: { status: 'concluido', ata: { presenca: 'presente' } } });
    assert.equal(ata.status, 200);
  });

  test('workshop compartilhado: marca presença, mas não inclui trilha alheia', async () => {
    const w = await api('POST', '/api/workshops', {
      body: {
        cicloId: ids.ciclo, tema: 'Comp', facilitador: 'Y', data: '2026-09-01', formato: 'presencial',
        trilhas: ['aceleracao', 'pre_aceleracao'], inscritos: [], presencas: [],
      },
    });
    const ok = await api('PATCH', `/api/workshops/${w.data.id}`, { as: 'ana', body: { inscritos: [ids.aceleracao], presencas: [ids.aceleracao] } });
    assert.equal(ok.status, 200, ok.data);
    const incluir = await api('PATCH', `/api/workshops/${w.data.id}`, { as: 'ana', body: { trilhas: ['aceleracao', 'pre_aceleracao', 'incubacao'] } });
    assert.equal(incluir.status, 403);
    const alheio = await api('PATCH', `/api/workshops/${w.data.id}`, { as: 'bia', body: { tema: 'x' } });
    assert.equal(alheio.status, 403);
  });

  test('usuários, ciclos e configurações ficam com o coordenador', async () => {
    assert.equal((await api('PATCH', '/api/settings/geral', { as: 'ana', body: { hubDriveUrl: 'https://x.com' } })).status, 403);
    assert.equal((await api('PATCH', '/api/users/u-bia', { as: 'ana', body: { perfil: 'coordenador' } })).status, 403);
    assert.equal((await api('PATCH', '/api/users/u-ana', { as: 'ana', body: { perfil: 'coordenador' } })).status, 403, 'nem o próprio perfil');
    assert.equal((await api('PATCH', `/api/ciclos/${ids.ciclo}`, { as: 'ana', body: { nome: 'x' } })).status, 403);
    assert.equal((await api('POST', '/api/ciclos', { as: 'ana', body: { nome: 'x', inicio: '2026-01-01', fim: '2026-12-31' } })).status, 403);
  });

  test('pode registrar o próprio acesso e editar o Demo Day (como a tela permite)', async () => {
    const acesso = await api('PATCH', '/api/users/u-ana', { as: 'ana', body: { ultimoAcesso: new Date().toISOString() } });
    assert.equal(acesso.status, 200);
    const demo = await api('PATCH', `/api/ciclos/${ids.ciclo}`, { as: 'ana', body: { demoDay: { data: '2026-12-01', local: 'Hub', startupsPrevistas: 3, materialUrl: '' } } });
    assert.equal(demo.status, 200);
    assert.equal(demo.data.demoDay.startupsPrevistas, 3);
  });
});

describe('cancelamento de checkpoints', () => {
  test('só exclui agendamento da trilha permitida e preserva ata já registrada', async () => {
    const body = { startupId: ids.aceleracao, data: '2026-11-25', hora: '15:00', formato: 'Presencial' };
    const agendado = await api('POST', '/api/checkpoints', { as: 'ana', body: { ...body, status: 'agendado' } });
    assert.equal(agendado.status, 201);
    const path = '/api/checkpoints/' + agendado.data.id;
    assert.equal((await api('DELETE', path, { as: 'bia' })).status, 403);
    assert.equal((await api('DELETE', path, { as: 'ana' })).status, 204);
    assert.equal((await api('DELETE', path, { as: 'ana' })).status, 204);
    const list = await api('GET', '/api/checkpoints', { as: 'ana' });
    assert.ok(!list.data.some((checkpoint) => checkpoint.id === agendado.data.id));
    const concluido = await api('POST', '/api/checkpoints', { as: 'ana', body: { ...body, status: 'concluido', ata: { presenca: 'presente' } } });
    assert.equal(concluido.status, 201);
    assert.equal((await api('DELETE', '/api/checkpoints/' + concluido.data.id, { as: 'ana' })).status, 409);
  });
});

describe('auditoria', () => {
  test('a API grava o autor e a data reais, ignorando o que o navegador manda', async () => {
    const r = await api('POST', '/api/audit', { as: 'ana', body: { usuarioId: 'u-coord', data: '2000-01-01T00:00:00Z', acao: 'acesso', descricao: 'Login' } });
    assert.equal(r.status, 201);
    assert.equal(r.data.usuarioId, 'u-ana');
    assert.notEqual(r.data.data.slice(0, 4), '2000');
  });

  test('não coordenador vê só a própria auditoria; ninguém altera ou apaga', async () => {
    const lista = (await api('GET', '/api/audit', { as: 'ana' })).data;
    assert.ok(lista.length > 0 && lista.every((a) => a.usuarioId === 'u-ana'));
    const id = lista[0].id;
    assert.equal((await api('PATCH', `/api/audit/${id}`, { body: { descricao: 'x' } })).status, 405);
    assert.equal((await api('DELETE', `/api/audit/${id}`)).status, 405);
  });
});
