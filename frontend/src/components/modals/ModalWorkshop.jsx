import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { CheckGroup, Field, Input, Select } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { required, useForm } from '../../hooks/useForm';
import { FORMATOS_WORKSHOP, TRILHAS } from '../../constants/domain';
import { isValidUrl, todayISO } from '../../utils/format';

/** Novo workshop / editar (RF28). Formato: Presencial ou On-line (adaptação pedida). */
export default function ModalWorkshop({ workshop, onClose }) {
  const { ciclo, create, update, log, inScope } = useData();
  const toast = useToast();
  const trilhas = TRILHAS.filter((t) => inScope(t.id));
  const { values, set, errors, saving, submit } = useForm(
    {
      tema: workshop?.tema || '', facilitador: workshop?.facilitador || '', data: workshop?.data || todayISO(),
      hora: workshop?.hora || '18:30', formato: workshop?.formato || '', local: workshop?.local || '',
      trilhas: workshop?.trilhas || trilhas.map((t) => t.id), materialUrl: workshop?.materialUrl || '',
    },
    (v) => ({
      tema: required(v.tema), facilitador: required(v.facilitador), data: required(v.data), formato: required(v.formato),
      trilhas: v.trilhas.length ? undefined : 'Escolha ao menos uma trilha',
      materialUrl: isValidUrl(v.materialUrl) ? undefined : 'Link inválido',
      local: v.formato === 'online' && v.local && /^https?:/.test(v.local) && !isValidUrl(v.local) ? 'Link inválido' : undefined,
    }),
  );

  const save = submit(async (v) => {
    if (workshop) await update('workshops', workshop.id, v);
    else await create('workshops', { ...v, cicloId: ciclo?.id, inscritos: [], presencas: [], presencaAberta: false });
    await log(workshop ? 'edicao' : 'cadastro', `Workshop "${v.tema}" ${workshop ? 'atualizado' : 'criado'}`);
    toast('Workshop salvo.');
    onClose();
  });

  return (
    <Modal
      title={workshop ? 'Editar workshop' : 'Novo workshop'}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <Button type="submit" disabled={saving}>Salvar</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      <div className="form-grid">
        <Field label="Tema" required error={errors.tema} className="full"><Input value={values.tema} onChange={set('tema')} /></Field>
        <Field label="Facilitador" required error={errors.facilitador}><Input value={values.facilitador} onChange={set('facilitador')} /></Field>
        <div className="form-grid">
          <Field label="Data" required error={errors.data}><Input type="date" value={values.data} onChange={set('data')} /></Field>
          <Field label="Horário"><Input type="time" value={values.hora} onChange={set('hora')} /></Field>
        </div>
        <Field label="Formato" required error={errors.formato}>
          <Select value={values.formato} onChange={set('formato')} options={FORMATOS_WORKSHOP} placeholder="Presencial ou on-line?" />
        </Field>
        <Field label={values.formato === 'online' ? 'Link da sala virtual' : 'Local'} error={errors.local}>
          <Input value={values.local} onChange={set('local')} placeholder={values.formato === 'online' ? 'https://meet.google.com/...' : 'Ex.: Auditório Hub'} />
        </Field>
        <Field label="Trilhas" required error={errors.trilhas} className="full">
          <CheckGroup options={trilhas} value={values.trilhas} onChange={set('trilhas')} />
        </Field>
        <Field label="Material de apoio (link)" error={errors.materialUrl} className="full">
          <Input value={values.materialUrl} onChange={set('materialUrl')} placeholder="https://drive.google.com/..." />
        </Field>
      </div>
    </Modal>
  );
}
