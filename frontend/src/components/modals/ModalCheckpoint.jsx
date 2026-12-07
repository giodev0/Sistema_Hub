import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Field, Input, Select, Textarea } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { GOOGLE_CALENDAR_SYNC } from '../../config/env';
import { required, useForm } from '../../hooks/useForm';
import { syncCheckpointCalendar } from '../../services/repositories';
import { FORMATOS_CHECKPOINT } from '../../constants/domain';
import { todayISO } from '../../utils/format';

/** Agendar checkpoint (protótipo 4.2). Também usado para reagendar. */
export default function ModalCheckpoint({ startupId, checkpoint, defaultDate, onClose, onSaved }) {
  const { scoped, db, create, update, log, startupName } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const [syncAgenda, setSyncAgenda] = useState(false);
  const equipe = db.users.filter((u) => u.status === 'ativo');
  const { values, set, errors, saving, submit } = useForm(
    {
      startupId: checkpoint?.startupId || startupId || '',
      data: checkpoint?.data || defaultDate || todayISO(),
      hora: checkpoint?.hora || '10:00',
      responsavelId: checkpoint?.responsavelId || user.id,
      formato: checkpoint?.formato || 'Google Meet',
      pauta: checkpoint?.pauta || 'Retomada dos encaminhamentos do último checkpoint e novas demandas.',
    },
    (v) => ({ startupId: required(v.startupId), data: required(v.data), hora: required(v.hora), responsavelId: required(v.responsavelId) }),
  );

  const save = submit(async (v) => {
    let saved;
    if (checkpoint) {
      saved = await update('checkpoints', checkpoint.id, { ...v, status: 'agendado' });
      await log('edicao', `Checkpoint de ${startupName(v.startupId)} reagendado para ${v.data.split('-').reverse().join('/')}`);
    } else {
      saved = await create('checkpoints', { ...v, status: 'agendado', ata: null });
      await log('cadastro', `Checkpoint agendado com ${startupName(v.startupId)}`);
    }
    if (GOOGLE_CALENDAR_SYNC && syncAgenda) {
      try {
        await syncCheckpointCalendar(saved.id);
        toast('Checkpoint salvo e sincronizado com a Agenda do Hub.');
      } catch (error) {
        toast(`Checkpoint salvo. ${error.message} Você pode repetir a sincronização ao abrir o checkpoint.`, 'error');
      }
    } else {
      toast('Checkpoint agendado.');
    }
    onSaved?.(saved);
    onClose();
  });

  return (
    <Modal
      title={checkpoint ? 'Reagendar checkpoint' : 'Agendar checkpoint'}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <Button type="submit" disabled={saving}>Agendar</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      <div className="form-grid">
        <Field label="Startup" required error={errors.startupId} className="full">
          <Select value={values.startupId} onChange={set('startupId')} options={scoped.startups.filter((s) => !s.descontinuada).map((s) => ({ id: s.id, label: s.nome }))} placeholder="Escolha..." disabled={Boolean(startupId || checkpoint)} />
        </Field>
        <Field label="Data" required error={errors.data}><Input type="date" value={values.data} onChange={set('data')} /></Field>
        <Field label="Horário" required error={errors.hora}><Input type="time" value={values.hora} onChange={set('hora')} /></Field>
        <Field label="Responsável" required error={errors.responsavelId}>
          <Select value={values.responsavelId} onChange={set('responsavelId')} options={equipe.map((u) => ({ id: u.id, label: u.nome }))} />
        </Field>
        <Field label="Formato"><Select value={values.formato} onChange={set('formato')} options={FORMATOS_CHECKPOINT} /></Field>
        <Field label="Pauta" className="full"><Textarea value={values.pauta} onChange={set('pauta')} /></Field>
        {GOOGLE_CALENDAR_SYNC && (
          <label className="row small full">
            <input type="checkbox" checked={syncAgenda} onChange={(e) => setSyncAgenda(e.target.checked)} />
            Sincronizar com a Agenda do Hub
          </label>
        )}
      </div>

    </Modal>
  );
}
