import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import FilterBar from '../components/ui/FilterBar';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import EmptyState from '../components/ui/EmptyState';
import Panel from '../components/ui/Panel';
import { Input, Select } from '../components/ui/Field';
import ModalMentor from '../components/modals/ModalMentor';
import ModalMentoria from '../components/modals/ModalMentoria';
import { useData } from '../contexts/DataContext';

export default function Mentorias() {
  const { scoped, ciclo } = useData();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [area, setArea] = useState('');
  const [status, setStatus] = useState('ativo');
  const [modal, setModal] = useState(null);

  const areas = [...new Set(scoped.mentors.map((m) => m.area))].sort();
  const noCiclo = (mentorId) => scoped.mentorias.filter((m) => m.mentorId === mentorId && m.status !== 'cancelada' && (!ciclo || m.data >= ciclo.inicio)).length;

  const list = scoped.mentors.filter((m) => {
    const t = q.trim().toLowerCase();
    const matchQ = !t || m.nome.toLowerCase().includes(t) || m.area.toLowerCase().includes(t) || m.expertises.some((e) => e.toLowerCase().includes(t));
    return matchQ && (!area || m.area === area) && (!status || m.status === status);
  }).sort((a, b) => a.nome.localeCompare(b.nome));

  return (
    <>
      <PageHeader
        title="Mentorias"
        subtitle="Base de mentores e agendamentos por área de necessidade."
        actions={(
          <>
            <Button variant="secondary" onClick={() => setModal({ type: 'mentor' })}>+ Cadastrar mentor</Button>
            <Button onClick={() => setModal({ type: 'mentoria' })}>Agendar mentoria</Button>
          </>
        )}
      />
      <FilterBar count={`${list.length} ${list.length === 1 ? 'mentor' : 'mentores'}${status === 'ativo' ? ' ativos' : ''}`}>
        <Input icon={Search} placeholder="Buscar por nome ou expertise" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar mentores" />
        <Select value={area} onChange={(e) => setArea(e.target.value)} options={areas} placeholder="Todas as áreas" aria-label="Área" />
        <Select value={status} onChange={(e) => setStatus(e.target.value)} options={[{ id: 'ativo', label: 'Ativos' }, { id: 'inativo', label: 'Inativos' }]} placeholder="Todos" aria-label="Status" />
      </FilterBar>

      {list.length === 0 ? <Panel><EmptyState title="Nenhum mentor encontrado" /></Panel> : (
        <div className="mentor-grid">
          {list.map((m) => (
            <article
              key={m.id}
              className="mentor-card"
              role="link"
              tabIndex={0}
              onClick={() => navigate(`/mentorias/${m.id}`)}
              onKeyDown={(e) => e.key === 'Enter' && navigate(`/mentorias/${m.id}`)}
            >
              <header>
                <Avatar name={m.nome} src={m.foto} size={48} />
                <div>
                  <strong>{m.nome}</strong>
                  <span>{m.vinculo}</span>
                </div>
                <Badge size="lg">{m.area}</Badge>
              </header>
              <div className="row-wrap">
                {m.expertises.map((e) => <span key={e} className="chip">{e}</span>)}
                {m.status === 'inativo' && <Badge tone="neutral" size="sm">Inativo</Badge>}
              </div>
              <footer>
                <span>{noCiclo(m.id)} mentorias no ciclo</span>
                <Button variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); setModal({ type: 'mentoria', mentorId: m.id }); }} disabled={m.status !== 'ativo'}>Agendar</Button>
              </footer>
            </article>
          ))}
        </div>
      )}

      {modal?.type === 'mentor' && <ModalMentor onClose={() => setModal(null)} />}
      {modal?.type === 'mentoria' && <ModalMentoria mentorId={modal.mentorId} onClose={() => setModal(null)} />}
    </>
  );
}
