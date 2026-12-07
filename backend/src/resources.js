// Mapeamento coleção (frontend) -> tabela (MySQL).
//  fields:   campos aceitos (camelCase) e seu tipo; a coluna é o snake_case equivalente
//  required: campos obrigatórios (NOT NULL sem DEFAULT no schema.sql)
//  json:     campos guardados em colunas JSON
//  scope:    como aplicar o filtro por trilha para analistas/bolsistas
//            'startup'  -> registro pertence a uma startup (coluna startup_id)
//            'self'     -> a própria tabela de startups
//            'trilhas'  -> workshops (lista de trilhas)
//            'docs'     -> documentos (startup opcional)
//            null       -> visível para todos os perfis
//  writeCoordOnly: apenas o coordenador pode criar/editar/excluir
//  noDelete:       registros que nunca são apagados (documentos são arquivados)
import { t } from './validation.js';

export const TRILHAS = ['pre_aceleracao', 'aceleracao', 'incubacao'];

const ref = t.id();
const irlScores = {
  check: (v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return 'deve ser um objeto com as notas';
    return Object.values(v).every((n) => typeof n === 'number' && n >= 0 && n <= 10) ? undefined : 'deve ter notas entre 0 e 10';
  },
};
const kr = { check: (v) => (v && typeof v === 'object' && typeof v.descricao === 'string' ? undefined : 'cada KR precisa de descrição') };

export const RESOURCES = {
  users: {
    fields: {
      nome: t.str(120), email: t.email(160), perfil: t.oneOf(['coordenador', 'analista', 'bolsista']),
      trilhas: t.list(t.oneOf(TRILHAS)), status: t.oneOf(['ativo', 'inativo']), ultimoAcesso: t.datetime(),
    },
    required: ['nome', 'email', 'perfil', 'trilhas'],
    json: ['trilhas'], scope: null, writeCoordOnly: true,
  },
  ciclos: {
    fields: { nome: t.str(20), inicio: t.date(), fim: t.date(), atual: t.bool(), demoDay: t.object() },
    required: ['nome', 'inicio', 'fim'],
    json: ['demoDay'], scope: null, writeCoordOnly: true,
  },
  marcos: {
    fields: { cicloId: ref, tipo: t.str(20), titulo: t.str(200), data: t.date(), descricao: t.text() },
    required: ['cicloId', 'tipo', 'titulo', 'data'],
    scope: null,
  },
  startups: {
    fields: {
      cicloId: ref, nome: t.str(120), cnpj: t.str(18), segmento: t.str(80), trilha: t.oneOf(TRILHAS),
      residencia: t.oneOf(['residente', 'nao_residente']), dataEntrada: t.date(), mantenedor: t.str(60),
      responsavelId: ref, descontinuada: t.bool(), driveFolderUrl: t.url(), contratoUrl: t.url(),
      descricao: t.text(), logo: t.image(),
    },
    required: ['cicloId', 'nome', 'segmento', 'trilha', 'residencia', 'dataEntrada'],
    scope: 'self',
  },
  founders: {
    fields: {
      startupId: ref, nome: t.str(120), cargo: t.str(60), email: t.email(160), telefone: t.str(20), cpf: t.str(14), foto: t.image(),
    },
    required: ['startupId', 'nome'],
    scope: 'startup',
  },
  checkpoints: {
    fields: {
      startupId: ref, data: t.date(), hora: t.time(), responsavelId: ref, formato: t.str(30), pauta: t.text(),
      status: t.oneOf(['agendado', 'concluido', 'falta']), ata: t.object(),
    },
    required: ['startupId', 'data', 'hora', 'formato'],
    json: ['ata'], scope: 'startup',
  },
  irls: {
    fields: {
      startupId: ref, semestre: t.str(6), data: t.date(), scores: irlScores, observacoes: t.object(),
      documentoUrl: t.url(), origem: t.oneOf(['manual', 'planilha']), autorId: ref,
    },
    required: ['startupId', 'semestre', 'data', 'scores'],
    json: ['scores', 'observacoes'], scope: 'startup',
  },
  okrs: {
    fields: {
      startupId: ref, semestre: t.str(6), numero: t.int(1, 1000), titulo: t.str(255), responsavel: t.str(120),
      prazo: t.date(), status: t.oneOf(['em_andamento', 'atencao', 'concluido']), krs: t.list(kr),
    },
    required: ['startupId', 'semestre', 'numero', 'titulo', 'krs'],
    json: ['krs'], scope: 'startup',
  },
  mentors: {
    fields: {
      nome: t.str(120), email: t.email(160), whatsapp: t.str(20), vinculo: t.str(60), area: t.str(60),
      expertises: t.list(t.str(80)), status: t.oneOf(['ativo', 'inativo']), foto: t.image(),
    },
    required: ['nome', 'email', 'vinculo', 'area', 'expertises'],
    json: ['expertises'], scope: null,
  },
  mentorias: {
    fields: {
      mentorId: ref, startupId: ref, data: t.date(), hora: t.time(), necessidade: t.str(255), formato: t.str(20),
      status: t.oneOf(['agendada', 'realizada', 'cancelada']), observacoes: t.text(),
    },
    required: ['mentorId', 'startupId', 'data', 'hora'],
    scope: 'startup',
  },
  workshops: {
    fields: {
      cicloId: ref, tema: t.str(200), facilitador: t.str(120), data: t.date(), hora: t.time(),
      formato: t.oneOf(['presencial', 'online']), local: t.str(255), trilhas: t.list(t.oneOf(TRILHAS)), materialUrl: t.url(),
      inscritos: t.list(ref), presencas: t.list(ref), presencaAberta: t.bool(),
    },
    required: ['cicloId', 'tema', 'facilitador', 'data', 'formato', 'trilhas', 'inscritos', 'presencas'],
    json: ['trilhas', 'inscritos', 'presencas'], scope: 'trilhas',
  },
  documents: {
    fields: {
      nome: t.str(255), startupId: ref, tipo: t.str(20), url: t.url(), responsavelId: ref,
      atualizadoEm: t.datetime(), arquivado: t.bool(),
    },
    required: ['nome', 'tipo', 'url', 'atualizadoEm'],
    scope: 'docs', noDelete: true,
  },
  ocorrencias: {
    fields: {
      startupId: ref, tipo: t.oneOf(['advertencia', 'migracao', 'residencia', 'falta', 'descontinuacao']),
      motivo: t.str(255), justificativa: t.text(), de: t.str(30), para: t.str(30), autorId: ref, data: t.datetime(),
    },
    required: ['startupId', 'tipo', 'data'],
    scope: 'startup',
  },
  audit: {
    fields: { data: t.datetime(), usuarioId: ref, acao: t.str(20), descricao: t.text() },
    required: ['acao', 'descricao'],
    scope: null, coordReadOnly: true, appendOnly: true,
  },
  settings: {
    fields: { hubDriveUrl: t.url(), irlSheetUrl: t.url() },
    scope: null, writeCoordOnly: true,
  },
};

export const toSnake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
export const toCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
