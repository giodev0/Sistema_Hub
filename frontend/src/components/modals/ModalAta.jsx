import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import ConfirmDialog from '../ui/ConfirmDialog';
import { Field, Input, Select, Textarea } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { GOOGLE_CALENDAR_SYNC } from '../../config/env';
import { useForm } from '../../hooks/useForm';
import { PRESENCA_CHECKPOINT } from '../../constants/domain';
import { formatDate, isValidUrl } from '../../utils/format';
import { googleCalendarLink } from '../../services/integrations';
import { syncCheckpointCalendar } from '../../services/repositories';

/**
 * Ata do checkpoint (protótipo 4.3) no template do Hub: pauta, decisões, encaminhamentos, pendências.
 * Registrar falta exige justificativa quando "falta justificada" (RF18); faltas alimentam o alerta RF19.
 */
export default function ModalAta({ checkpoint, onClose, onReschedule, onEditSchedule }) {
  const { update, create, remove, log, startupName, scoped } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const [syncing, setSyncing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const prev = scoped.checkpoints
    .filter((c) => c.startupId === checkpoint.startupId && c.data < checkpoint.data && c.ata?.encaminhamentos)
    .sort((a, b) => (a.data < b.data ? 1 : -1))[0];

  const { values, set, errors, saving, submit } = useForm(
    {
      presenca: checkpoint.ata?.presenca || 'presente',
      justificativa: checkpoint.ata?.justificativa || '',
      pauta: checkpoint.pauta || '',
      decisoes: checkpoint.ata?.decisoes || '',
      encaminhamentos: checkpoint.ata?.encaminhamentos || '',
      pendencias: checkpoint.ata?.pendencias || '',
      ataUrl: checkpoint.ata?.ataUrl || '',
    },
    (v) => ({
      justificativa: v.presenca === 'falta_justificada' && !v.justificativa.trim() ? 'Informe a justificativa' : undefined,
      encaminhamentos: v.presenca === 'presente' && !v.encaminhamentos.trim() ? 'Registre ao menos um encaminhamento' : undefined,
      ataUrl: isValidUrl(v.ataUrl) ? undefined : 'Link inválido',
    }),
  );

  const ehFalta = values.presenca !== 'presente';

  const save = submit(async (v) => {
    const { pauta, ...ata } = v;
    const status = v.presenca === 'presente' ? 'concluido' : 'falta';
    await update('checkpoints', checkpoint.id, { pauta, status, ata });
    if (status === 'falta') {
      await create('ocorrencias', { startupId: checkpoint.startupId, tipo: 'falta', motivo: v.justificativa || 'Sem justificativa', autorId: user.id, data: new Date().toISOString() });
    }
    await log('edicao', `Ata do checkpoint de ${startupName(checkpoint.startupId)} registrada (${status === 'falta' ? 'falta' : 'concluído'})`);
    toast(status === 'falta' ? 'Falta registrada. Lembre-se de reagendar.' : 'Ata salva.');
    onClose();
    if (status === 'falta' && onReschedule) onReschedule(checkpoint);
  });

  const calLink = googleCalendarLink({
    titulo: `Checkpoint | ${startupName(checkpoint.startupId)}`, data: checkpoint.data, hora: checkpoint.hora,
    descricao: checkpoint.pauta, local: checkpoint.formato,
  });

  const syncAgenda = async () => {
    setSyncing(true);
    try {
      await syncCheckpointCalendar(checkpoint.id);
      toast('Checkpoint sincronizado com a Agenda do Hub.');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const cancelCheckpoint = async () => {
    setCancelling(true);
    try {
      await remove('checkpoints', checkpoint.id);
      toast('Checkpoint desmarcado.');
      onClose();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (confirming) {
    return (
      <ConfirmDialog
        title="Desmarcar checkpoint?"
        message="O agendamento será removido da agenda do Hub. Se foi sincronizado com o Google Agenda do Hub, o evento também será removido de lá."
        danger
        pending={cancelling}
        confirmLabel={cancelling ? 'Desmarcando…' : 'Desmarcar checkpoint'}
        onConfirm={cancelCheckpoint}
        onClose={() => setConfirming(false)}
      />
    );
  }

  return (
    <Modal
      title={`Ata do checkpoint — ${startupName(checkpoint.startupId)}`}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <Button type="submit" disabled={saving}>{ehFalta ? 'Registrar falta' : 'Salvar ata'}</Button>
          <Button variant="secondary" onClick={onClose}>Fechar</Button>
        </>
      )}
    >
      <div className="form-grid">
        <Field label="Data"><Input value={`${formatDate(checkpoint.data)} às ${checkpoint.hora} · ${checkpoint.formato}`} readOnly /></Field>
        <Field label="Presença da startup"><Select value={values.presenca} onChange={set('presenca')} options={PRESENCA_CHECKPOINT} /></Field>
        {prev && (
          <div className="full prev-box">
            <strong>Encaminhamentos do checkpoint anterior ({formatDate(prev.data)})</strong>
            <p>{prev.ata.encaminhamentos}</p>
          </div>
        )}
        {ehFalta ? (
          <Field label="Justificativa da falta" required={values.presenca === 'falta_justificada'} error={errors.justificativa} className="full">
            <Textarea value={values.justificativa} onChange={set('justificativa')} />
          </Field>
        ) : (
          <>
            <Field label="Pauta" className="full"><Textarea value={values.pauta} onChange={set('pauta')} /></Field>
            <Field label="Decisões" className="full"><Textarea value={values.decisoes} onChange={set('decisoes')} /></Field>
            <Field label="Encaminhamentos" required error={errors.encaminhamentos} className="full"><Textarea value={values.encaminhamentos} onChange={set('encaminhamentos')} /></Field>
            <Field label="Pendências" className="full"><Textarea value={values.pendencias} onChange={set('pendencias')} /></Field>
          </>
        )}
        <Field label="Link da ata no Google Drive" error={errors.ataUrl} className="full" hint="Opcional: documento da ata na pasta da startup.">
          <Input value={values.ataUrl} onChange={set('ataUrl')} placeholder="https://docs.google.com/..." />
        </Field>
      </div>
      {checkpoint.status === 'agendado' && (
        <div className="row-wrap">
          <Button variant="danger" size="sm" disabled={saving || syncing} onClick={() => setConfirming(true)}>Desmarcar checkpoint</Button>
          {onEditSchedule && <Button variant="secondary" size="sm" disabled={saving || syncing} onClick={onEditSchedule}>Reagendar</Button>}
          {GOOGLE_CALENDAR_SYNC ? (
            <Button variant="secondary" size="sm" icon={CalendarPlus} disabled={saving || syncing} onClick={syncAgenda}>
              {syncing ? 'Sincronizando…' : 'Sincronizar com a Agenda do Hub'}
            </Button>
          ) : (
            <a className="row small" href={calLink} target="_blank" rel="noopener noreferrer"><CalendarPlus size={15} /> Adicionar ao Google Agenda</a>
          )}
        </div>
      )}
    </Modal>
  );
}
