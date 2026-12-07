import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import DateTile from '../components/ui/DateTile';
import EmptyState from '../components/ui/EmptyState';
import ModalCheckpoint from '../components/modals/ModalCheckpoint';
import ModalAta from '../components/modals/ModalAta';
import { useData } from '../contexts/DataContext';
import { MESES_LONGOS, parseDate, toISODate, todayISO } from '../utils/format';

const DIAS = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];

/** Monta as semanas (segunda a domingo) que cobrem o mês. */
function montarCalendarioMes(year, month) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // segunda = 0
  const start = new Date(year, month, 1 - offset);
  const last = new Date(year, month + 1, 0);
  const weeks = Math.ceil((offset + last.getDate()) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

export default function Checkpoints() {
  const { scoped, startupName, userName } = useData();
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [modal, setModal] = useState(null);
  const hoje = todayISO();

  const byDay = useMemo(() => {
    const map = {};
    scoped.checkpoints.forEach((c) => { (map[c.data] ||= []).push(c); });
    Object.values(map).forEach((l) => l.sort((a, b) => (a.hora < b.hora ? -1 : 1)));
    return map;
  }, [scoped.checkpoints]);

  const days = montarCalendarioMes(cursor.y, cursor.m);
  const move = (delta) => setCursor(({ y, m }) => { const d = new Date(y, m + delta, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  const proximos = scoped.checkpoints.filter((c) => c.status === 'agendado' && c.data >= hoje)
    .sort((a, b) => (a.data + a.hora < b.data + b.hora ? -1 : 1));
  const atrasados = scoped.checkpoints.filter((c) => c.status === 'agendado' && c.data < hoje)
    .sort((a, b) => (a.data < b.data ? -1 : 1));

  return (
    <>
      <PageHeader
        title="Checkpoints"
        subtitle="Agenda mensal, atas, presença e reagendamentos."
        actions={<Button onClick={() => setModal({ type: 'new' })}>+ Agendar checkpoint</Button>}
      />
      <div className="dash-row dash-row-even">
        <Panel
          title={`Agenda - ${MESES_LONGOS[cursor.m]} ${cursor.y}`}
          actions={(
            <div className="row">
              <Button variant="ghost" size="sm" onClick={() => { const d = new Date(); setCursor({ y: d.getFullYear(), m: d.getMonth() }); }}>Hoje</Button>
              <button className="icon-btn icon-btn-sm" onClick={() => move(-1)} aria-label="Mês anterior"><ChevronLeft size={16} /></button>
              <button className="icon-btn icon-btn-sm" onClick={() => move(1)} aria-label="Próximo mês"><ChevronRight size={16} /></button>
            </div>
          )}
        >
          <div className="calendar">
            {DIAS.map((d) => <div key={d} className="cal-head">{d}</div>)}
            {days.map((d) => {
              const iso = toISODate(d);
              const items = byDay[iso] || [];
              const outside = d.getMonth() !== cursor.m;
              return (
                <div
                  key={iso}
                  className={`cal-cell ${outside ? 'is-outside' : ''} ${iso === hoje ? 'is-today' : ''}`}
                  onDoubleClick={() => setModal({ type: 'new', date: iso })}
                  title="Clique duas vezes para agendar neste dia"
                >
                  <span className="cal-day">{d.getDate()}</span>
                  {items.map((c) => (
                    <button key={c.id} className={`cal-event is-${c.status}`} onClick={() => setModal({ type: 'ata', checkpoint: c })} title={`${c.hora} ${startupName(c.startupId)} — ${c.status}`}>
                      {c.hora} {startupName(c.startupId)}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
          <div className="legend cal-legend">
            <span><i className="lg-agendado" /> Agendado</span>
            <span><i className="lg-concluido" /> Concluído</span>
            <span><i className="lg-falta" /> Falta</span>
          </div>
        </Panel>

        <Panel title="Próximos checkpoints" actions={<Badge size="sm">{proximos.length} agendados</Badge>} flush>
          {atrasados.length > 0 && (
            <div className="overdue">
              <strong>{atrasados.length} sem ata registrada</strong>
              {atrasados.map((c) => (
                <button key={c.id} className="link-btn" onClick={() => setModal({ type: 'ata', checkpoint: c })}>
                  {startupName(c.startupId)} ({parseDate(c.data).toLocaleDateString('pt-BR')})
                </button>
              ))}
            </div>
          )}
          {proximos.length === 0 && <EmptyState title="Nenhum checkpoint agendado" />}
          {proximos.slice(0, 6).map((c) => (
            <div key={c.id} className="activity-row">
              <DateTile date={c.data} hora={c.hora} />
              <div className="activity-text">
                <strong>{startupName(c.startupId)}</strong>
                <span>{userName(c.responsavelId)} | {c.formato}</span>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setModal({ type: 'ata', checkpoint: c })}>Abrir</Button>
            </div>
          ))}
        </Panel>
      </div>

      {modal?.type === 'new' && <ModalCheckpoint defaultDate={modal.date} onClose={() => setModal(null)} />}
      {modal?.type === 'reschedule' && <ModalCheckpoint startupId={modal.startupId} onClose={() => setModal(null)} />}
      {modal?.type === 'edit-schedule' && <ModalCheckpoint checkpoint={modal.checkpoint} onClose={() => setModal(null)} />}
      {modal?.type === 'ata' && (
        <ModalAta
          checkpoint={modal.checkpoint}
          onClose={() => setModal(null)}
          onReschedule={(c) => setModal({ type: 'reschedule', startupId: c.startupId })}
          onEditSchedule={() => setModal({ type: 'edit-schedule', checkpoint: modal.checkpoint })}
        />
      )}
    </>
  );
}
