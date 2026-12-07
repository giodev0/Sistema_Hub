import { useState } from 'react';
import { Laptop, MapPin } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import DateTile from '../components/ui/DateTile';
import EmptyState from '../components/ui/EmptyState';
import Tabs from '../components/ui/Tabs';
import ModalWorkshop from '../components/modals/ModalWorkshop';
import ModalParticipantes from '../components/modals/ModalParticipantes';
import { useData } from '../contexts/DataContext';
import { trilhaLabel } from '../constants/domain';
import { todayISO } from '../utils/format';

export default function Workshops() {
  const { scoped, inScope } = useData();
  const [tab, setTab] = useState('proximos');
  const [modal, setModal] = useState(null);
  const hoje = todayISO();

  const all = [...scoped.workshops].sort((a, b) => (a.data < b.data ? -1 : 1));
  const proximos = all.filter((w) => w.data >= hoje);
  const realizados = all.filter((w) => w.data < hoje).reverse();
  const list = tab === 'proximos' ? proximos : realizados;
  const visiveis = (ids) => ids.filter((id) => scoped.startups.some((s) => s.id === id)).length;

  return (
    <>
      <PageHeader
        title="Workshops"
        subtitle="Atividades formativas mensais e controle de participação."
        actions={<Button onClick={() => setModal({ type: 'new' })}>+ Novo workshop</Button>}
      />
      <Panel title="Programação do ciclo" flush>
        <Tabs tabs={[{ id: 'proximos', label: 'Próximos', count: proximos.length }, { id: 'realizados', label: 'Realizados', count: realizados.length }]} active={tab} onChange={setTab} />
        {list.length === 0 && <EmptyState title={tab === 'proximos' ? 'Nenhum workshop agendado' : 'Nenhum workshop realizado ainda'} />}
        {list.map((w) => (
          <div key={w.id} className="activity-row workshop-row">
            <DateTile date={w.data} hora={w.hora} />
            <div className="activity-text">
              <strong>{w.tema}</strong>
              <span>
                Facilitador: {w.facilitador} | {w.trilhas.length === 3 ? 'Todas as trilhas' : w.trilhas.filter(inScope).map(trilhaLabel).join(' + ')} | {' '}
                {w.formato === 'online' ? <><Laptop size={13} /> On-line</> : <><MapPin size={13} /> {w.local || 'Presencial'}</>}
              </span>
              <div className="row-wrap">
                <Badge size="sm">{visiveis(w.inscritos)} inscritos</Badge>
                {w.data < hoje && <Badge size="sm" tone="success">{visiveis(w.presencas)} presentes</Badge>}
                {w.presencaAberta && <Badge size="sm">Presença aberta</Badge>}
              </div>
            </div>
            <div className="row-actions">
              <Button variant="secondary" onClick={() => setModal({ type: 'participants', workshop: w })}>Participantes</Button>
              {w.materialUrl
                ? <Button variant="secondary" href={w.materialUrl}>Material</Button>
                : <Button variant="secondary" onClick={() => setModal({ type: 'edit', workshop: w })}>Editar</Button>}
              {w.materialUrl && <Button variant="ghost" size="sm" onClick={() => setModal({ type: 'edit', workshop: w })}>Editar</Button>}
            </div>
          </div>
        ))}
      </Panel>

      {modal?.type === 'new' && <ModalWorkshop onClose={() => setModal(null)} />}
      {modal?.type === 'edit' && <ModalWorkshop workshop={modal.workshop} onClose={() => setModal(null)} />}
      {modal?.type === 'participants' && <ModalParticipantes workshop={modal.workshop} onClose={() => setModal(null)} />}
    </>
  );
}
