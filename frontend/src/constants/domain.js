// Vocabulário do domínio do Unifor Hub (ver Requisitos V1 — glossário).

export const TRILHAS = [
  { id: 'pre_aceleracao', label: 'Pré-Aceleração', short: 'Pré-aceleração' },
  { id: 'aceleracao', label: 'Aceleração', short: 'Aceleração' },
  { id: 'incubacao', label: 'Incubação', short: 'Incubação' },
];
export const trilhaLabel = (id) => TRILHAS.find((t) => t.id === id)?.label ?? id;

export const PERFIS = [
  { id: 'coordenador', label: 'Coordenador' },
  { id: 'analista', label: 'Analista' },
  { id: 'bolsista', label: 'Bolsista' },
];
export const perfilLabel = (id) => PERFIS.find((p) => p.id === id)?.label ?? id;

export const RESIDENCIA = [
  { id: 'residente', label: 'Residente' },
  { id: 'nao_residente', label: 'Não residente' },
];
export const residenciaLabel = (id) => RESIDENCIA.find((r) => r.id === id)?.label ?? id;


/** Eixos do diagnóstico IRL, na mesma ordem da planilha usada pelas analistas. */
export const IRL_EIXOS = [
  { id: 'mercado', label: 'Mercado' },
  { id: 'produto', label: 'Produto' },
  { id: 'equipe', label: 'Equipe' },
  { id: 'modeloNegocio', label: 'Modelo de negócio' },
  { id: 'escalabilidade', label: 'Escalabilidade' },
];

export const STATUS_STARTUP = {
  regular: { label: 'Regular', tone: 'success' },
  atencao: { label: 'Atenção', tone: 'warning' },
  advertencia: { label: 'Advertência', tone: 'danger' },
  descontinuada: { label: 'Descontinuada', tone: 'neutral' },
};

export const MOTIVOS_ADVERTENCIA = [
  'Faltas recorrentes',
  'Baixa participação na trilha',
  'Descumprimento de encaminhamentos',
  'Outro',
];

export const PRESENCA_CHECKPOINT = [
  { id: 'presente', label: 'Presente' },
  { id: 'falta_justificada', label: 'Falta justificada' },
  { id: 'falta', label: 'Falta sem justificativa' },
];

export const FORMATOS_CHECKPOINT = ['Google Meet', 'Presencial'];
export const FORMATOS_WORKSHOP = [
  { id: 'presencial', label: 'Presencial' },
  { id: 'online', label: 'On-line' },
];

export const TIPOS_DOCUMENTO = [
  { id: 'ata', label: 'Ata' },
  { id: 'diagnostico', label: 'Diagnóstico' },
  { id: 'contrato', label: 'Contrato' },
  { id: 'acordo', label: 'Acordo' },
  { id: 'apresentacao', label: 'Apresentação' },
  { id: 'outro', label: 'Outro' },
];
export const tipoDocLabel = (id) => TIPOS_DOCUMENTO.find((t) => t.id === id)?.label ?? id;

export const VINCULOS_MENTOR = ['Professor Unifor', 'Especialista externo voluntário', 'Mentor de mantenedor'];

export const TIPOS_MARCO = [
  { id: 'inicio', label: 'Início do ciclo', icon: 'hourglass' },
  { id: 'palestra', label: 'Palestra', icon: 'mic' },
  { id: 'workshop', label: 'Workshop', icon: 'activity' },
  { id: 'irl', label: 'IRL', icon: 'target' },
  { id: 'okr', label: 'OKRs', icon: 'target' },
  { id: 'evento', label: 'Evento', icon: 'calendar' },
  { id: 'demoday', label: 'Demo Day', icon: 'presentation' },
  { id: 'outro', label: 'Outro', icon: 'calendar' },
];

export const ACOES_AUDITORIA = [
  { id: 'acesso', label: 'Acesso' },
  { id: 'cadastro', label: 'Cadastro' },
  { id: 'edicao', label: 'Edição' },
  { id: 'advertencia', label: 'Advertência' },
  { id: 'migracao', label: 'Migração' },
  { id: 'usuario', label: 'Usuário' },
  { id: 'importacao', label: 'Importação' },
];

/** Regra de alerta de faltas (RF19): 2 faltas seguidas ou 3 no ciclo. */
export const REGRA_FALTAS = { seguidas: 2, noCiclo: 3 };
