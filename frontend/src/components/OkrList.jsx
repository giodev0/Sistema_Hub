import { useState } from 'react';
import Badge from './ui/Badge';
import Button from './ui/Button';
import ProgressBar from './ui/ProgressBar';
import EmptyState from './ui/EmptyState';
import ModalOkr from './modals/ModalOkr';
import { formatDate } from '../utils/format';

const STATUS = {
  em_andamento: { label: 'Em andamento', tone: 'blue' },
  atencao: { label: 'Atenção', tone: 'warning' },
  concluido: { label: 'Concluído', tone: 'success' },
};

/** Lista de objetivos com key results e barras de progresso (layout do protótipo "OKRs | Startup"). */
export default function OkrList({ okrs, startupId }) {
  const [edit, setEdit] = useState(null);
  if (!okrs.length) {
    return (
      <>
        <EmptyState title="Nenhum objetivo cadastrado">Use “Novo objetivo” para registrar os OKRs do semestre.</EmptyState>
        {edit === 'new' && <ModalOkr startupId={startupId} onClose={() => setEdit(null)} />}
      </>
    );
  }
  return (
    <div className="okr-list">
      {okrs.map((o) => (
        <article key={o.id} className="okr-card">
          <header>
            <div>
              <strong>{String(o.numero).padStart(2, '0')} | {o.titulo}</strong>
              <span>Responsável: {o.responsavel || '—'} | Prazo {formatDate(o.prazo)}</span>
            </div>
            <div className="row">
              <Badge tone={STATUS[o.status]?.tone}>{STATUS[o.status]?.label}</Badge>
              <Button variant="secondary" size="sm" onClick={() => setEdit(o)}>Revisar</Button>
            </div>
          </header>
          <ul>
            {o.krs.map((k, i) => (
              <li key={k.id}>
                <span>KR{i + 1} | {k.descricao}</span>
                <strong>{Math.round(k.progresso)}%</strong>
                <ProgressBar value={k.progresso} size="sm" label={`Progresso KR${i + 1}`} />
              </li>
            ))}
          </ul>
        </article>
      ))}
      {edit && <ModalOkr startupId={startupId} okr={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </div>
  );
}
