import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import FilterBar from '../components/ui/FilterBar';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import EmptyState from '../components/ui/EmptyState';
import { Input, Select } from '../components/ui/Field';
import ModalStartup from '../components/modals/ModalStartup';
import ModalImportarStartups from '../components/modals/ModalImportarStartups';
import { useData } from '../contexts/DataContext';
import { STATUS_STARTUP, TRILHAS, residenciaLabel, trilhaLabel } from '../constants/domain';
import { irlAtual, notaIrl, statusStartup } from '../utils/metrics';
import { formatDate } from '../utils/format';

const TRILHA_TONE = { pre_aceleracao: 'blue', aceleracao: 'blue', incubacao: 'blue' };

export default function Startups() {
  const { scoped, ciclo, inScope } = useData();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [trilha, setTrilha] = useState('');
  const [status, setStatus] = useState('');
  const [modal, setModal] = useState(null);

  const rows = useMemo(() => scoped.startups.map((s) => {
    const cks = scoped.checkpoints.filter((c) => c.startupId === s.id && c.status !== 'agendado').sort((a, b) => (a.data < b.data ? 1 : -1));
    const founders = scoped.founders.filter((f) => f.startupId === s.id);
    return {
      ...s,
      founders,
      ultimoCk: cks[0]?.data,
      irl: notaIrl(irlAtual(scoped.irls, s.id)),
      status: statusStartup(s, { checkpoints: scoped.checkpoints, ocorrencias: scoped.ocorrencias, ciclo }),
    };
  }), [scoped, ciclo]);

  const filtered = rows.filter((s) => {
    const term = q.trim().toLowerCase();
    const matchQ = !term || s.nome.toLowerCase().includes(term) || (s.cnpj || '').includes(term) || s.founders.some((f) => f.nome.toLowerCase().includes(term));
    return matchQ && (!trilha || s.trilha === trilha) && (!status || s.status === status);
  }).sort((a, b) => a.nome.localeCompare(b.nome));

  return (
    <>
      <PageHeader
        title="Startups"
        subtitle="Cadastro, trilha, residência e histórico de participação."
        actions={(
          <>
            <Button variant="secondary" icon={Download} onClick={() => setModal('csv')}>Importar CSV</Button>
            <Button onClick={() => setModal('new')}>+ Nova startup</Button>
          </>
        )}
      />
      <FilterBar count={`${filtered.length} ${filtered.length === 1 ? 'resultado' : 'resultados'}`}>
        <Input icon={Search} placeholder="Buscar por nome, CNPJ ou founder" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar startups" />
        <Select value={trilha} onChange={(e) => setTrilha(e.target.value)} options={TRILHAS.filter((t) => inScope(t.id))} placeholder="Todas as trilhas" aria-label="Filtrar por trilha" />
        <Select value={status} onChange={(e) => setStatus(e.target.value)} options={Object.entries(STATUS_STARTUP).map(([id, v]) => ({ id, label: v.label }))} placeholder="Todos os status" aria-label="Filtrar por status" />
      </FilterBar>

      <Panel flush>
        {filtered.length === 0 ? (
          <EmptyState title="Nenhuma startup encontrada">Ajuste os filtros ou cadastre uma nova startup.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Startup</th><th>Trilha</th><th>Segmento</th><th>Residência</th><th>Último Checkpoint</th><th>IRL</th><th>Status</th></tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} className="is-clickable" onClick={() => navigate(`/startups/${s.id}`)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate(`/startups/${s.id}`)}>
                    <td>
                      <div className="cell-entity">
                        <Avatar name={s.nome} src={s.logo} size={50} square />
                        <div><strong>{s.nome}</strong><span>{s.cnpj ? `CNPJ ${s.cnpj}` : 'Sem CNPJ'}</span></div>
                      </div>
                    </td>
                    <td><Badge tone={TRILHA_TONE[s.trilha]}>{trilhaLabel(s.trilha)}</Badge></td>
                    <td>{s.segmento}</td>
                    <td>{residenciaLabel(s.residencia)}</td>
                    <td>{s.ultimoCk ? formatDate(s.ultimoCk) : '—'}</td>
                    <td className="strong">{s.irl?.toFixed(1) ?? '—'}</td>
                    <td><Badge tone={STATUS_STARTUP[s.status].tone}>{STATUS_STARTUP[s.status].label}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {modal === 'new' && <ModalStartup onClose={() => setModal(null)} onSaved={(s) => navigate(`/startups/${s.id}`)} />}
      {modal === 'csv' && <ModalImportarStartups onClose={() => setModal(null)} />}
    </>
  );
}
