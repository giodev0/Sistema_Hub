import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Field, Select } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { usePermissions } from '../../hooks/usePermissions';
import { SYMPLA_IMPORT } from '../../config/env';
import { trilhaLabel } from '../../constants/domain';
import { listSymplaEvents, previewSymplaAttendance } from '../../services/repositories';
import { formatDate } from '../../utils/format';

/** Inscrições e presença de um workshop, com revisão dos dados vindos da Sympla. */
export default function ModalParticipantes({ workshop, onClose }) {
  const { scoped, update, log } = useData();
  const { isCoord } = usePermissions();
  const toast = useToast();
  const elegiveis = scoped.startups.filter((s) => !s.descontinuada && workshop.trilhas.includes(s.trilha));
  const [inscritos, setInscritos] = useState(workshop.inscritos);
  const [presencas, setPresencas] = useState(workshop.presencas);
  const [aberta, setAberta] = useState(workshop.presencaAberta);
  const [eventoId, setEventoId] = useState('');
  const [eventos, setEventos] = useState(null);
  const [sugestoes, setSugestoes] = useState(null);
  const [consultando, setConsultando] = useState(false);
  const [erroConsulta, setErroConsulta] = useState('');

  const toggle = (list, setList, id) => setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const buscarEventos = async () => {
    setConsultando(true);
    setErroConsulta('');
    try {
      const pagina = await listSymplaEvents(eventos?.cursor);
      setEventos({ eventos: [...(eventos?.eventos ?? []), ...pagina.eventos], cursor: pagina.cursor });
    } catch (error) {
      setErroConsulta(error.message);
    } finally {
      setConsultando(false);
    }
  };

  const consultarSympla = async () => {
    setConsultando(true);
    setErroConsulta('');
    setSugestoes(null);
    try {
      setSugestoes(await previewSymplaAttendance(workshop.id, eventoId.trim()));
    } catch (error) {
      setErroConsulta(error.message);
    } finally {
      setConsultando(false);
    }
  };

  const aplicarSugestoes = () => {
    setInscritos((atuais) => [...new Set([...atuais, ...sugestoes.inscritos])]);
    setPresencas((atuais) => [...new Set([...atuais, ...sugestoes.presencas])]);
    setSugestoes(null);
    toast('Sugestões marcadas. Revise a lista e clique em Salvar.');
  };

  const save = async () => {
    await update('workshops', workshop.id, { inscritos, presencas: presencas.filter((p) => inscritos.includes(p)), presencaAberta: aberta });
    await log('edicao', `Participantes do workshop "${workshop.tema}" atualizados`);
    toast('Participantes salvos.');
    onClose();
  };

  return (
    <Modal
      title={`Participantes — ${workshop.tema}`}
      onClose={onClose}
      footer={(
        <>
          <Button onClick={save} disabled={consultando}>Salvar</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      {SYMPLA_IMPORT && isCoord && (
        <div className="field">
          <Field label={eventos?.eventos.length ? 'Evento do Sympla' : undefined} htmlFor="sympla-evento-id" error={erroConsulta}>
            {eventos?.eventos.length > 0 && (
              <Select
                id="sympla-evento-id" value={eventoId} disabled={consultando} placeholder="Escolha um evento"
                options={eventos.eventos.map((evento) => ({
                  id: evento.id, label: evento.data ? `${formatDate(evento.data.slice(0, 10))} · ${evento.nome}` : evento.nome,
                }))}
                onChange={(e) => {
                  setEventoId(e.target.value);
                  setSugestoes(null);
                  setErroConsulta('');
                }}
              />
            )}
          </Field>
          <div className="row-wrap">
            {(!eventos || eventos.cursor) && (
              <Button size="sm" variant="secondary" onClick={buscarEventos} disabled={consultando}>
                {eventos ? 'Carregar mais eventos' : 'Buscar eventos no Sympla'}
              </Button>
            )}
            {eventoId && <Button size="sm" variant="secondary" onClick={consultarSympla} disabled={consultando}>Consultar inscrições</Button>}
            {sugestoes?.inscritos.length > 0 && <Button size="sm" variant="secondary" onClick={aplicarSugestoes}>Aplicar sugestões</Button>}
          </div>
          {consultando && <span role="status" className="small">Consultando o Sympla…</span>}
          {eventos?.eventos.length === 0 && !eventos.cursor && <span role="status" className="small">Nenhum evento encontrado.</span>}
          {sugestoes && (
            <div role="status" className="small">
              <strong>{sugestoes.evento}</strong>
              <div>{sugestoes.total} inscrições consultadas · {sugestoes.inscritos.length} startups inscritas · {sugestoes.presencas.length} presentes</div>
              <div>{sugestoes.semCorrespondencia} sem correspondência · {sugestoes.ambiguos} com mais de uma startup possível</div>
            </div>
          )}
        </div>
      )}
      <label className="row">
        <input type="checkbox" checked={aberta} onChange={(e) => setAberta(e.target.checked)} /> Presença aberta (registro de check-in em andamento)
      </label>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Startup</th><th>Trilha</th><th>Inscrita</th><th>Presente</th></tr></thead>
          <tbody>
            {elegiveis.map((s) => (
              <tr key={s.id}>
                <td>{s.nome}</td>
                <td>{trilhaLabel(s.trilha)}</td>
                <td><input type="checkbox" checked={inscritos.includes(s.id)} onChange={() => toggle(inscritos, setInscritos, s.id)} aria-label={`${s.nome} inscrita`} /></td>
                <td><input type="checkbox" checked={presencas.includes(s.id)} disabled={!inscritos.includes(s.id)} onChange={() => toggle(presencas, setPresencas, s.id)} aria-label={`${s.nome} presente`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">{inscritos.length} inscritas · {presencas.filter((p) => inscritos.includes(p)).length} presentes</p>

    </Modal>
  );
}
