import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MessageCircle, Pencil } from 'lucide-react';
import Button from '../components/ui/Button';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import EmptyState from '../components/ui/EmptyState';
import DateTile from '../components/ui/DateTile';
import ModalMentor from '../components/modals/ModalMentor';
import ModalMentoria from '../components/modals/ModalMentoria';
import { useData } from '../contexts/DataContext';
import { formatDate, formatPhone, todayISO, whatsappLink } from '../utils/format';

const STATUS = { agendada: { label: 'Agendada', tone: 'blue' }, realizada: { label: 'Realizada', tone: 'success' }, cancelada: { label: 'Cancelada', tone: 'neutral' } };

/**
 * Perfil do mentor (adaptação pedida): nome, e-mail, WhatsApp, área, última mentoria
 * e histórico de todas as vezes em que esteve no Hub.
 */
export default function PerfilMentor() {
  const { id } = useParams();
  const { scoped, db, startupName } = useData();
  const [modal, setModal] = useState(null);
  const m = scoped.mentors.find((x) => x.id === id);
  if (!m) return <EmptyState title="Mentor não encontrado" action={<Link to="/mentorias">← Voltar para mentorias</Link>} />;

  // Histórico completo do mentor: inclui startups de outras trilhas, mas só mostra o nome das que você acessa
  const historico = db.mentorias.filter((x) => x.mentorId === m.id).sort((a, b) => (a.data < b.data ? 1 : -1));
  const visivel = new Set(scoped.startups.map((s) => s.id));
  const hoje = todayISO();
  const realizadas = historico.filter((x) => x.status === 'realizada' && x.data <= hoje);
  const ultima = realizadas[0];
  const proxima = historico.filter((x) => x.status === 'agendada' && x.data >= hoje).sort((a, b) => (a.data < b.data ? -1 : 1))[0];
  const startupsAtendidas = new Set(realizadas.map((x) => x.startupId)).size;
  const wa = whatsappLink(m.whatsapp);

  return (
    <>
      <div className="profile-top">
        <Link to="/mentorias" className="back-link"><ArrowLeft size={14} /> Voltar para mentorias</Link>
        <div className="page-actions">
          <Button variant="secondary" icon={Pencil} onClick={() => setModal({ type: 'edit' })}>Editar</Button>
          <Button onClick={() => setModal({ type: 'agendar' })} disabled={m.status !== 'ativo'}>Agendar mentoria</Button>
        </div>
      </div>

      <div className="mentor-profile">
        <Panel className="mentor-side">
          <div className="mentor-id">
            <Avatar name={m.nome} src={m.foto} size={96} />
            <h1>{m.nome}</h1>
            <span className="muted">{m.vinculo}</span>
            <Badge size="lg">{m.area}</Badge>
            {m.status === 'inativo' && <Badge tone="neutral">Inativo</Badge>}
          </div>
          <dl className="contact-list">
            <div><dt>E-mail</dt><dd><a href={`mailto:${m.email}`}><Mail size={15} /> {m.email}</a></dd></div>
            <div><dt>WhatsApp</dt><dd>{wa ? <a href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} /> {formatPhone(m.whatsapp)}</a> : '—'}</dd></div>
            <div><dt>Área da mentoria</dt><dd>{m.area}</dd></div>
            <div><dt>Expertises</dt><dd className="row-wrap">{m.expertises.map((e) => <span key={e} className="chip">{e}</span>)}</dd></div>
          </dl>
        </Panel>

        <div className="stack-lg">
          <div className="info-grid info-grid-3">
            <div className="info-card"><span>Última mentoria</span><strong>{ultima ? formatDate(ultima.data) : 'Nenhuma ainda'}</strong>{ultima && <small>{visivel.has(ultima.startupId) ? startupName(ultima.startupId) : 'Outra trilha'}</small>}</div>
            <div className="info-card"><span>Vezes no Hub</span><strong>{realizadas.length}</strong><small>{startupsAtendidas} startups atendidas</small></div>
            <div className="info-card"><span>Próxima mentoria</span><strong>{proxima ? formatDate(proxima.data) : '—'}</strong>{proxima && <small>{proxima.hora} · {visivel.has(proxima.startupId) ? startupName(proxima.startupId) : 'Outra trilha'}</small>}</div>
          </div>

          <Panel title="Histórico de mentorias" subtitle="Todas as vezes em que o mentor atendeu startups do Hub" flush>
            {historico.length === 0 && <EmptyState title="Nenhuma mentoria registrada" />}
            {historico.map((x) => {
              const pode = visivel.has(x.startupId);
              return (
                <div key={x.id} className="activity-row">
                  <DateTile date={x.data} hora={x.hora} />
                  <div className="activity-text">
                    <strong>{pode ? startupName(x.startupId) : 'Startup de outra trilha'}</strong>
                    <span>{x.necessidade || 'Necessidade não informada'} | {x.formato}</span>
                    {pode && x.observacoes && <span className="small">{x.observacoes}</span>}
                  </div>
                  <Badge tone={STATUS[x.status].tone} size="sm">{STATUS[x.status].label}</Badge>
                  {pode && <Button variant="secondary" size="sm" onClick={() => setModal({ type: 'registro', mentoria: x })}>{x.status === 'agendada' ? 'Registrar' : 'Abrir'}</Button>}
                </div>
              );
            })}
          </Panel>
        </div>
      </div>

      {modal?.type === 'edit' && <ModalMentor mentor={m} onClose={() => setModal(null)} />}
      {modal?.type === 'agendar' && <ModalMentoria mentorId={m.id} onClose={() => setModal(null)} />}
      {modal?.type === 'registro' && <ModalMentoria mentoria={modal.mentoria} onClose={() => setModal(null)} />}
    </>
  );
}
