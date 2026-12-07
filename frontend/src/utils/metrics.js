// Regras de negócio e indicadores calculados a partir dos dados (sem estado próprio).
import { IRL_EIXOS, REGRA_FALTAS } from '../constants/domain';
import { parseDate, semestreDe, todayISO } from './format';

export const ehFalta = (c) => c.status === 'falta';

/** Média das notas dos eixos de um diagnóstico IRL (1 casa decimal). */
export function notaIrl(irl) {
  if (!irl) return null;
  const notas = IRL_EIXOS.map((e) => Number(irl.scores?.[e.id])).filter((v) => !Number.isNaN(v));
  if (!notas.length) return null;
  return Math.round((notas.reduce((a, b) => a + b, 0) / notas.length) * 10) / 10;
}

export function irlsDaStartup(irls, startupId) {
  return irls.filter((i) => i.startupId === startupId).sort((a, b) => (a.data < b.data ? -1 : 1));
}

export function irlAtual(irls, startupId) {
  const list = irlsDaStartup(irls, startupId);
  return list[list.length - 1] || null;
}

export function checkpointsDaStartup(checkpoints, startupId) {
  return checkpoints.filter((c) => c.startupId === startupId).sort((a, b) => (a.data < b.data ? -1 : 1));
}

/** Regra RF19: alerta quando há 2 faltas seguidas ou 3 faltas no ciclo. */
export function alertaFaltas(checkpoints, startupId) {
  const realizados = checkpointsDaStartup(checkpoints, startupId).filter((c) => c.status !== 'agendado');
  let seguidas = 0;
  let maxSeguidas = 0;
  realizados.forEach((c) => {
    seguidas = ehFalta(c) ? seguidas + 1 : 0;
    maxSeguidas = Math.max(maxSeguidas, seguidas);
  });
  const total = realizados.filter(ehFalta).length;
  return { total, alerta: maxSeguidas >= REGRA_FALTAS.seguidas || total >= REGRA_FALTAS.noCiclo };
}

export function advertenciasAtivas(ocorrencias, startupId, ciclo) {
  return ocorrencias.filter(
    (o) => o.startupId === startupId && o.tipo === 'advertencia' && (!ciclo || o.data.slice(0, 10) >= ciclo.inicio),
  );
}

/** Status exibido na lista: Descontinuada > Advertência > Atenção (faltas) > Regular. */
export function statusStartup(startup, { checkpoints, ocorrencias, ciclo }) {
  if (startup.descontinuada) return 'descontinuada';
  if (advertenciasAtivas(ocorrencias, startup.id, ciclo).length) return 'advertencia';
  if (alertaFaltas(checkpoints, startup.id).alerta) return 'atencao';
  return 'regular';
}

export const mesmoMes = (iso, ref = new Date()) => {
  const d = parseDate(iso);
  return d && d.getMonth() === ref.getMonth() && d.getFullYear() === ref.getFullYear();
};

/** Indicadores do dashboard para um conjunto de startups visíveis. */
export function indicadoresPainel({ startups, checkpoints, irls, mentorias, ocorrencias, ciclo }) {
  const ativas = startups.filter((s) => !s.descontinuada);
  const idsStartupsAtivas = new Set(ativas.map((s) => s.id));
  const checkpointsDoMes = checkpoints.filter((c) => idsStartupsAtivas.has(c.startupId) && mesmoMes(c.data));
  const concluidos = checkpointsDoMes.filter((c) => c.status === 'concluido');
  const agendados = checkpointsDoMes.filter((c) => c.status === 'agendado');
  const faltas = checkpointsDoMes.filter(ehFalta);
  const startupsComCheckpoint = new Set(checkpointsDoMes.map((c) => c.startupId));
  const pendentes = ativas.filter((s) => !startupsComCheckpoint.has(s.id)).length;
  const startupsConcluidas = new Set(concluidos.map((c) => c.startupId)).size;
  const cobertura = ativas.length ? (startupsConcluidas / ativas.length) * 100 : 0;

  const semestre = semestreDe(todayISO());
  const startupsComIrl = new Set(irls.filter((i) => i.semestre === semestre && idsStartupsAtivas.has(i.startupId)).map((i) => i.startupId));
  const irlPendentes = ativas.filter((s) => !startupsComIrl.has(s.id));

  const mentoriasDoMes = mentorias.filter((m) => idsStartupsAtivas.has(m.startupId) && mesmoMes(m.data) && m.status !== 'cancelada');
  const startupsComMentoria = new Set(mentoriasDoMes.map((m) => m.startupId));
  const semMentoria = ativas.filter((s) => !startupsComMentoria.has(s.id));

  const comFaltas = ativas.filter((s) => alertaFaltas(checkpoints, s.id).alerta);
  const advertidas = ativas.filter((s) => advertenciasAtivas(ocorrencias, s.id, ciclo).length);

  return {
    ativas,
    cobertura,
    checkpointsMes: { concluidos: concluidos.length, agendados: agendados.length, pendentes, faltas: faltas.length },
    irlAplicado: ativas.length ? (startupsComIrl.size / ativas.length) * 100 : 0,
    irlPendentes,
    semestre,
    mentoriasUsadas: startupsComMentoria.size,
    semMentoria,
    comFaltas,
    advertidas,
  };
}

/** Percentual de presença da startup nos workshops já realizados das suas trilhas. */
export function frequenciaWorkshops(workshops, startup) {
  const hoje = todayISO();
  const realizados = workshops.filter((w) => w.data <= hoje && w.trilhas.includes(startup.trilha));
  if (!realizados.length) return null;
  const presente = realizados.filter((w) => w.presencas.includes(startup.id)).length;
  return (presente / realizados.length) * 100;
}

export function progressoOkrs(okrs) {
  const krs = okrs.flatMap((o) => o.krs || []);
  if (!krs.length) return null;
  return krs.reduce((a, k) => a + Number(k.progresso || 0), 0) / krs.length;
}

/** Meses decorridos do ciclo até hoje (mínimo 1) — base da meta de 1 checkpoint por mês. */
export function mesesDecorridos(ciclo) {
  if (!ciclo) return 1;
  const ini = parseDate(ciclo.inicio);
  const now = new Date();
  return Math.max(1, (now.getFullYear() - ini.getFullYear()) * 12 + (now.getMonth() - ini.getMonth()) + 1);
}
