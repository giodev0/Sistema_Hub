import { useState } from 'react';
import {
  Activity, Calendar, Hourglass, Mic, Pencil, Presentation, RefreshCw, Rocket, Target,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Panel from '../components/ui/Panel';
import StatCard from '../components/ui/StatCard';
import IconCircle from '../components/ui/IconCircle';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import { ModalCiclo, ModalDemoDay, ModalMarco } from '../components/modals/ModaisCiclo';
import { useData } from '../contexts/DataContext';
import { usePermissions } from '../hooks/usePermissions';
import { TIPOS_MARCO, trilhaLabel } from '../constants/domain';
import { formatDate, todayISO } from '../utils/format';

const ICONS = { hourglass: Hourglass, mic: Mic, activity: Activity, target: Target, calendar: Calendar, presentation: Presentation };

export default function Ciclos() {
  const { ciclo, scoped } = useData();
  const { canManageCycles } = usePermissions();
  const [modal, setModal] = useState(null);
  const [filtro, setFiltro] = useState('');
  if (!ciclo) return <EmptyState title="Nenhum ciclo cadastrado" />;

  const hoje = todayISO();
  const dd = ciclo.demoDay || {};
  const ativas = scoped.startups.filter((s) => !s.descontinuada);
  const trilhas = new Set(ativas.map((s) => s.trilha));

  // Linha do tempo do ciclo: marcos registrados (palestras, eventos, IRL…) + workshops do ciclo
  const itens = [
    ...scoped.marcos.map((m) => ({ ...m, origem: 'marco' })),
    ...scoped.workshops.map((w) => ({ id: w.id, tipo: 'workshop', titulo: `Workshop: ${w.tema}`, data: w.data, descricao: `Facilitador: ${w.facilitador} · ${w.trilhas.map(trilhaLabel).join(', ')}`, origem: 'workshop' })),
  ].filter((i) => !filtro || i.tipo === filtro).sort((a, b) => (a.data < b.data ? -1 : 1));

  return (
    <>
      <PageHeader
        title="Ciclos e Demo Day"
        subtitle="Gestão do período anual das trilhas e do marco de encerramento."
        actions={canManageCycles && <Button onClick={() => setModal({ type: 'ciclo' })}>+ Novo ciclo</Button>}
      />
      <div className="stat-grid stat-grid-3">
        <StatCard label="Ciclo atual" value={ciclo.nome} icon={RefreshCw} note={`${formatDate(ciclo.inicio)} — ${formatDate(ciclo.fim)}`} />
        <StatCard label="Startups no ciclo" value={ativas.length} icon={Rocket} note={`${trilhas.size} ${trilhas.size === 1 ? 'trilha ativa' : 'trilhas ativas'}`} />
        <StatCard label="Demo Day" value={dd.data ? formatDate(dd.data) : 'A definir'} icon={Presentation} note={dd.data && dd.data > hoje ? 'Data preliminar' : 'Atualize os dados do evento'} tone="warning" />
      </div>

      <div className="dash-row dash-row-even">
        <Panel
          title="Marcos do ciclo"
          subtitle="Tudo o que aconteceu e está previsto: palestras, workshops, IRL, eventos…"
          actions={(
            <>
              <select className="input select mini-select" value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Filtrar marcos">
                <option value="">Todos</option>
                {TIPOS_MARCO.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
              <Button variant="secondary" size="sm" onClick={() => setModal({ type: 'marco' })}>+ Adicionar</Button>
            </>
          )}
          flush
        >
          {itens.length === 0 && <EmptyState title="Nenhum marco registrado" />}
          <div className="timeline">
            {itens.map((i) => {
              const tipo = TIPOS_MARCO.find((t) => t.id === i.tipo);
              const Icon = ICONS[tipo?.icon] || Calendar;
              return (
                <div key={i.id} className={`timeline-item ${i.data > hoje ? 'is-future' : ''}`}>
                  <IconCircle icon={Icon} size={66} />
                  <div>
                    <strong>{i.titulo}</strong>
                    <span>{formatDate(i.data)}{i.descricao ? ` | ${i.descricao}` : ''}</span>
                    <div className="row-wrap">
                      <Badge size="sm" tone={i.data > hoje ? 'neutral' : 'blue'}>{tipo?.label || i.tipo}</Badge>
                      {i.origem === 'marco' && <button className="link-btn small" onClick={() => setModal({ type: 'marco', marco: i })}>Editar</button>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel title="Demo Day" actions={<Button variant="secondary" size="sm" icon={Pencil} onClick={() => setModal({ type: 'demoday' })}>Editar</Button>}>
          <div className="info-grid info-grid-2">
            <div className="info-card"><span>Data</span><strong>{dd.data ? formatDate(dd.data) : 'A definir'}</strong></div>
            <div className="info-card"><span>Local</span><strong>{dd.local || '—'}</strong></div>
            <div className="info-card"><span>Startups previstas</span><strong>{dd.startupsPrevistas ?? '—'}</strong></div>
            <div className="info-card"><span>Material</span><strong>{dd.materialUrl ? 'Enviado' : 'Não enviado'}</strong></div>
          </div>
          {dd.materialUrl ? (
            <div className="callout mt-24">
              <strong>Material de apresentação</strong>
              <Button variant="secondary" href={dd.materialUrl}>Abrir no Google Drive</Button>
            </div>
          ) : (
            <button className="callout callout-btn mt-24" onClick={() => setModal({ type: 'demoday' })}>
              <strong>Material de apresentação</strong>
              <span className="muted">Vincule o arquivo no Google Drive quando estiver disponível.</span>
            </button>
          )}
        </Panel>
      </div>

      {modal?.type === 'ciclo' && <ModalCiclo onClose={() => setModal(null)} />}
      {modal?.type === 'marco' && <ModalMarco marco={modal.marco} onClose={() => setModal(null)} />}
      {modal?.type === 'demoday' && <ModalDemoDay onClose={() => setModal(null)} />}
    </>
  );
}
