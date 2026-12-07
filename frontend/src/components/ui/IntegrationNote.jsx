import { Plug } from 'lucide-react';
import { INTEGRATIONS } from '../../services/integrations';

/** Aviso honesto sobre o estado de uma integração externa. */
export default function IntegrationNote({ id, compact }) {
  const it = INTEGRATIONS[id];
  if (!it) return null;
  return (
    <div className={`integration-note ${compact ? 'is-compact' : ''}`}>
      <Plug size={16} aria-hidden="true" />
      <div>
        <strong>{it.nome}: integração pendente de configuração.</strong>{' '}
        {!compact && <span>{it.funcionaHoje} Pendente: {it.pendente}</span>}
      </div>
    </div>
  );
}
