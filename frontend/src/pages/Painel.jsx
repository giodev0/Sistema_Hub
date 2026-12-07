import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Presentation, Rocket, Target, TriangleAlert, Upload } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import StatCard from '../components/ui/StatCard';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import DateTile from '../components/ui/DateTile';
import IconCircle from '../components/ui/IconCircle';
import EmptyState from '../components/ui/EmptyState';
import TrilhaBarChart from '../components/charts/TrilhaBarChart';
import DonutChart from '../components/charts/DonutChart';
import ModalStartup from '../components/modals/ModalStartup';
import { useData } from '../contexts/DataContext';
import { TRILHAS, trilhaLabel } from '../constants/domain';
import { indicadoresPainel } from '../utils/metrics';
import { downloadText, toCSV } from '../utils/csv';
import { pct, todayISO } from '../utils/format';

export default function Painel() {
  const data = useData();
  const { scoped, ciclo, inScope, userName, startupName } = data;
  const navigate = useNavigate();
  const [newStartup, setNewStartup] = useState(false);
  const m = useMemo(() => indicadoresPainel({ ...scoped, ciclo }), [scoped, ciclo]);

  const trilhasVisiveis = TRILHAS.filter((t) => inScope(t.id));
  const chartData = trilhasVisiveis.map((t) => {
    const list = m.ativas.filter((s) => s.trilha === t.id);
    return {
      trilha: t.short,
      residente: list.filter((s) => s.residencia === 'residente').length,
      naoResidente: list.filter((s) => s.residencia === 'nao_residente').length,
    };
  });

  const hoje = todayISO();
  const atividades = [
    ...scoped.checkpoints.filter((c) => c.status === 'agendado' && c.data >= hoje)
      .map((c) => ({ key: c.id, data: c.data, hora: c.hora, tipo: 'Checkpoint', titulo: `Checkpoint | ${startupName(c.startupId)}`, sub: `Responsável: ${userName(c.responsavelId)} | ${c.formato}`, to: '/checkpoints' })),
    ...scoped.mentorias.filter((x) => x.status === 'agendada' && x.data >= hoje)
      .map((x) => {
        const mentor = scoped.mentors.find((mt) => mt.id === x.mentorId);
        return { key: x.id, data: x.data, hora: x.hora, tipo: 'Mentoria', titulo: `Mentoria de ${mentor?.area || ''} | ${startupName(x.startupId)}`, sub: `Mentor: ${mentor?.nome || '—'} | ${x.formato}`, to: `/mentorias/${x.mentorId}` };
      }),
    ...scoped.workshops.filter((w) => w.data >= hoje)
      .map((w) => ({ key: w.id, data: w.data, hora: w.hora, tipo: 'Workshop', titulo: w.tema, sub: `Trilhas: ${w.trilhas.map(trilhaLabel).join(' e ')}`, to: '/workshops' })),
  ].sort((a, b) => (a.data + a.hora < b.data + b.hora ? -1 : 1)).slice(0, 3);

  const nomes = (list) => list.slice(0, 3).map((s) => s.nome).join(', ') + (list.length > 3 ? ` e mais ${list.length - 3}` : '');
  const atencoes = [
    m.comFaltas.length > 0 && { key: 'f', icon: TriangleAlert, titulo: `${m.comFaltas.length} ${m.comFaltas.length === 1 ? 'startup' : 'startups'} com faltas recorrentes`, sub: `${nomes(m.comFaltas)} atingiram o limiar de alerta para acompanhamento.`, to: m.comFaltas.length === 1 ? `/startups/${m.comFaltas[0].id}` : '/startups' },
    m.irlPendentes.length > 0 && { key: 'i', icon: Target, titulo: `${m.irlPendentes.length} ${m.irlPendentes.length === 1 ? 'diagnóstico IRL pendente' : 'diagnósticos IRL pendentes'}`, sub: `Semestre ${m.semestre}: ${nomes(m.irlPendentes)}.`, to: '/irl-okrs' },
    m.semMentoria.length > 0 && { key: 'm', icon: Presentation, titulo: `${m.semMentoria.length} ${m.semMentoria.length === 1 ? 'startup ainda sem mentoria' : 'startups ainda sem mentoria'} no mês`, sub: 'Use a busca de mentores por área para sugerir conexões.', to: '/mentorias' },
  ].filter(Boolean);

  const exportar = () => {
    const rows = [
      { k: 'Ciclo', v: ciclo?.nome },
      { k: 'Startups ativas', v: m.ativas.length },
      ...chartData.flatMap((c) => [{ k: `${c.trilha} — residentes`, v: c.residente }, { k: `${c.trilha} — não residentes`, v: c.naoResidente }]),
      { k: 'Cobertura de checkpoints (mês)', v: pct(m.cobertura) },
      { k: 'Checkpoints concluídos / agendados / pendentes / faltas', v: `${m.checkpointsMes.concluidos} / ${m.checkpointsMes.agendados} / ${m.checkpointsMes.pendentes} / ${m.checkpointsMes.faltas}` },
      { k: `IRL aplicado (${m.semestre})`, v: pct(m.irlAplicado) },
      { k: 'Mentorias utilizadas no mês', v: `${m.mentoriasUsadas} de ${m.ativas.length}` },
      { k: 'Advertências ativas', v: m.advertidas.length },
    ];
    downloadText(`resumo_ciclo_${ciclo?.nome}_${hoje}.csv`, toCSV([{ label: 'Indicador', value: 'k' }, { label: 'Valor', value: 'v' }], rows));
  };

  const total = m.ativas.length;
  return (
    <>
      <PageHeader
        title="Painel do ciclo"
        subtitle={`Visão consolidada do ciclo ${ciclo?.nome || ''}${trilhasVisiveis.length < TRILHAS.length ? ` · ${trilhasVisiveis.map((t) => t.label).join(', ')}` : ''}.`}
        actions={(
          <>
            <Button variant="secondary" icon={Upload} onClick={exportar}>Exportar resumo</Button>
            <Button onClick={() => setNewStartup(true)}>+ Nova startup</Button>
          </>
        )}
      />

      <div className="stat-grid">
        <StatCard label="Startups ativas" value={total} icon={Rocket} note={`${trilhasVisiveis.length} ${trilhasVisiveis.length === 1 ? 'trilha' : 'trilhas'} no seu acesso`} />
        <StatCard label="Cobertura de checkpoints" value={pct(m.cobertura)} icon={Calendar} note={`${m.checkpointsMes.concluidos} concluídos no mês`} tone={m.cobertura >= 70 ? 'success' : 'warning'} />
        <StatCard label="IRL aplicado" value={pct(m.irlAplicado)} icon={Target} note={m.irlPendentes.length ? `${m.irlPendentes.length} ${m.irlPendentes.length === 1 ? 'diagnóstico pendente' : 'diagnósticos pendentes'}` : 'Todos aplicados'} tone={m.irlPendentes.length ? 'warning' : 'success'} />
        <StatCard label="Mentorias utilizadas" value={`${m.mentoriasUsadas} de ${total}`} icon={Presentation} note={`${pct(total ? (m.mentoriasUsadas / total) * 100 : 0)} da cota mensal`} />
        <StatCard label="Advertências ativas" value={m.advertidas.length} icon={TriangleAlert} note={m.comFaltas.length ? `${m.comFaltas.length} ${m.comFaltas.length === 1 ? 'exige' : 'exigem'} acompanhamento` : 'Sem alertas de faltas'} tone={m.comFaltas.length ? 'warning' : 'success'} />
      </div>

      <div className="dash-row aligned-panels">
        <Panel
          title="Startups por trilha"
          subtitle="Distribuição entre residentes e não residentes"
          actions={(
            <div className="legend">
              <span><i style={{ background: 'var(--chart-residente)' }} /> Residente</span>
              <span><i style={{ background: 'var(--chart-nao-residente)' }} /> Não residente</span>
            </div>
          )}
          className="dash-chart"
        >
          {total ? <TrilhaBarChart data={chartData} /> : <EmptyState title="Nenhuma startup no ciclo" />}
          <div className="trilha-totals">
            {chartData.map((c) => (
              <span key={c.trilha}><strong>{c.residente + c.naoResidente}</strong> {c.trilha} · {c.residente} res. / {c.naoResidente} não res.</span>
            ))}
          </div>
        </Panel>

        <Panel title="Cobertura de checkpoints" subtitle="Mês atual" actions={<Link to="/checkpoints" className="small-link">Ver agenda</Link>} className="dash-donut">
          <div className="donut-layout">
            <DonutChart value={m.cobertura} label="Concluídos" />
            <dl className="donut-legend">
              <div><dt>Concluídos</dt><dd>{m.checkpointsMes.concluidos}</dd></div>
              <div><dt>Agendados</dt><dd>{m.checkpointsMes.agendados}</dd></div>
              <div><dt>Pendentes</dt><dd>{m.checkpointsMes.pendentes}</dd></div>
              <div><dt>Faltas</dt><dd className="tone-danger">{m.checkpointsMes.faltas}</dd></div>
            </dl>
          </div>
        </Panel>
      </div>

      <div className="dash-row dash-row-even">
        <Panel title="Próximas atividades" actions={<Button variant="secondary" size="sm" onClick={() => navigate('/checkpoints')}>Ver calendário</Button>} flush>
          {atividades.length === 0 && <EmptyState title="Nenhuma atividade agendada" />}
          {atividades.map((a) => (
            <Link key={a.key} to={a.to} className="activity-row">
              <DateTile date={a.data} hora={a.hora} />
              <div className="activity-text">
                <strong>{a.titulo}</strong>
                <span>{a.sub}</span>
              </div>
              <Badge size="sm">{a.tipo}</Badge>
            </Link>
          ))}
        </Panel>

        <Panel title="Atenções do ciclo" actions={atencoes.length > 0 && <Badge tone="warning" size="sm">{atencoes.length} pendências</Badge>} flush>
          {atencoes.length === 0 && <EmptyState title="Tudo em dia">Nenhuma pendência no ciclo.</EmptyState>}
          <div className="timeline">
            {atencoes.map((a) => (
              <Link key={a.key} to={a.to} className="timeline-item">
                <IconCircle icon={a.icon} size={66} />
                <div>
                  <strong>{a.titulo}</strong>
                  <span>{a.sub}</span>
                </div>
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      {newStartup && <ModalStartup onClose={() => setNewStartup(false)} onSaved={(s) => navigate(`/startups/${s.id}`)} />}
    </>
  );
}
