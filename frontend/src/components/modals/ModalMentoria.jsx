import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Field, Input, Select, Textarea } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { required, useForm } from '../../hooks/useForm';
import { mesmoMes } from '../../utils/metrics';
import { todayISO } from '../../utils/format';

/** Agendar mentoria (protótipo 6.2) ou registrar o resultado de uma mentoria existente. */
export default function ModalMentoria({ mentorId, mentoria, onClose }) {
  const { scoped, create, update, log, startupName } = useData();
  const toast = useToast();
  const { values, set, errors, saving, submit } = useForm(
    {
      startupId: mentoria?.startupId || '', mentorId: mentoria?.mentorId || mentorId || '',
      data: mentoria?.data || todayISO(), hora: mentoria?.hora || '10:00',
      necessidade: mentoria?.necessidade || '', formato: mentoria?.formato || 'Online',
      status: mentoria?.status || 'agendada', observacoes: mentoria?.observacoes || '',
    },
    (v) => ({ startupId: required(v.startupId), mentorId: required(v.mentorId), data: required(v.data), hora: required(v.hora) }),
  );

  // Cota prevista: 1 mentoria por mês por startup (aviso, não bloqueio)
  const jaUsouCota = !mentoria && values.startupId && scoped.mentorias.some(
    (m) => m.startupId === values.startupId && m.status !== 'cancelada' && mesmoMes(m.data, new Date(`${values.data}T12:00`)),
  );

  const save = submit(async (v) => {
    const mentorNome = scoped.mentors.find((m) => m.id === v.mentorId)?.nome;
    if (mentoria) await update('mentorias', mentoria.id, v);
    else await create('mentorias', v);
    await log(mentoria ? 'edicao' : 'cadastro', `Mentoria ${mentoria ? 'atualizada' : 'agendada'}: ${startupName(v.startupId)} com ${mentorNome}`);
    toast(mentoria ? 'Mentoria atualizada.' : 'Mentoria agendada.');
    onClose();
  });

  return (
    <Modal
      title={mentoria ? 'Registro da mentoria' : 'Agendar mentoria'}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <Button type="submit" disabled={saving}>{mentoria ? 'Salvar' : 'Agendar'}</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      <div className="form-grid">
        <Field label="Startup" required error={errors.startupId}>
          <Select value={values.startupId} onChange={set('startupId')} options={scoped.startups.filter((s) => !s.descontinuada).map((s) => ({ id: s.id, label: s.nome }))} placeholder="Escolha..." />
        </Field>
        <Field label="Mentor" required error={errors.mentorId}>
          <Select value={values.mentorId} onChange={set('mentorId')} options={scoped.mentors.filter((m) => m.status === 'ativo' || m.id === values.mentorId).map((m) => ({ id: m.id, label: `${m.nome} — ${m.area}` }))} placeholder="Escolha..." />
        </Field>
        <Field label="Data" required error={errors.data}><Input type="date" value={values.data} onChange={set('data')} /></Field>
        <Field label="Horário" required error={errors.hora}><Input type="time" value={values.hora} onChange={set('hora')} /></Field>
        <Field label="Necessidade identificada" className="full"><Input value={values.necessidade} onChange={set('necessidade')} placeholder="Ex.: precificação B2B" /></Field>
        <Field label="Formato"><Select value={values.formato} onChange={set('formato')} options={['Online', 'Presencial']} /></Field>
        {mentoria && (
          <Field label="Status">
            <Select value={values.status} onChange={set('status')} options={[{ id: 'agendada', label: 'Agendada' }, { id: 'realizada', label: 'Realizada' }, { id: 'cancelada', label: 'Cancelada' }]} />
          </Field>
        )}
        {mentoria && <Field label="Observações / encaminhamentos" className="full"><Textarea value={values.observacoes} onChange={set('observacoes')} /></Field>}
      </div>
      {jaUsouCota && <p className="field-hint tone-warning">Esta startup já tem mentoria registrada neste mês (cota prevista: 1 por mês).</p>}

    </Modal>
  );
}
