import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Field, Select, Textarea } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { required, useForm } from '../../hooks/useForm';
import { MOTIVOS_ADVERTENCIA } from '../../constants/domain';

/** Gerar advertência (protótipo 3.4). Fica no histórico da startup e na auditoria. */
export default function ModalAdvertencia({ startupId, onClose }) {
  const { scoped, create, log, startupName } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const { values, set, errors, saving, submit } = useForm(
    { startupId: startupId || '', motivo: '', justificativa: '' },
    (v) => ({ startupId: required(v.startupId), motivo: required(v.motivo), justificativa: required(v.justificativa) }),
  );

  const save = submit(async (v) => {
    await create('ocorrencias', { ...v, tipo: 'advertencia', autorId: user.id, data: new Date().toISOString() });
    await log('advertencia', `Advertência registrada para ${startupName(v.startupId)} | Motivo: ${v.motivo}`);
    toast('Advertência registrada.');
    onClose();
  });

  return (
    <Modal
      title="Gerar advertência"
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <Button type="submit" variant="danger" disabled={saving}>Gerar advertência</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      <div className="form-grid">
        <Field label="Startup" required error={errors.startupId}>
          <Select value={values.startupId} onChange={set('startupId')} options={scoped.startups.map((s) => ({ id: s.id, label: s.nome }))} placeholder="Escolha..." disabled={Boolean(startupId)} />
        </Field>
        <Field label="Motivo" required error={errors.motivo}>
          <Select value={values.motivo} onChange={set('motivo')} options={MOTIVOS_ADVERTENCIA} placeholder="Escolha..." />
        </Field>
        <Field label="Justificativa" required error={errors.justificativa} className="full">
          <Textarea value={values.justificativa} onChange={set('justificativa')} placeholder="Descreva o ocorrido (ex.: datas das faltas)." />
        </Field>
      </div>
    </Modal>
  );
}
