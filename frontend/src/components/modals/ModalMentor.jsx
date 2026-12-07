import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Field, Input, Select } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { required, useForm } from '../../hooks/useForm';
import { VINCULOS_MENTOR } from '../../constants/domain';
import { formatPhone } from '../../utils/format';

/** Cadastro de mentor (RF25): nome, contato, vínculo, área, expertises e status. */
export default function ModalMentor({ mentor, onClose, onSaved }) {
  const { create, update, log } = useData();
  const toast = useToast();
  const { values, set, errors, saving, submit } = useForm(
    {
      nome: mentor?.nome || '', email: mentor?.email || '', whatsapp: mentor?.whatsapp ? formatPhone(mentor.whatsapp) : '',
      vinculo: mentor?.vinculo || '', area: mentor?.area || '', expertises: mentor?.expertises?.join(', ') || '',
      status: mentor?.status || 'ativo',
    },
    (v) => ({
      nome: required(v.nome),
      area: required(v.area),
      vinculo: required(v.vinculo),
      email: required(v.email) || (!/^\S+@\S+\.\S+$/.test(v.email) ? 'E-mail inválido' : undefined),
      whatsapp: v.whatsapp && v.whatsapp.replace(/\D/g, '').length < 10 ? 'Número incompleto' : undefined,
    }),
  );

  const save = submit(async (v) => {
    const data = {
      ...v,
      whatsapp: v.whatsapp.replace(/\D/g, ''),
      expertises: v.expertises.split(',').map((s) => s.trim()).filter(Boolean),
    };
    const saved = mentor ? await update('mentors', mentor.id, data) : await create('mentors', { ...data, foto: '' });
    await log(mentor ? 'edicao' : 'cadastro', `Mentor ${v.nome} ${mentor ? 'atualizado' : 'cadastrado'}`);
    toast('Mentor salvo.');
    onSaved?.(saved);
    onClose();
  });

  return (
    <Modal
      title={mentor ? 'Editar mentor' : 'Cadastrar mentor'}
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
        <Field label="Nome" required error={errors.nome}><Input value={values.nome} onChange={set('nome')} /></Field>
        <Field label="E-mail" required error={errors.email}><Input type="email" value={values.email} onChange={set('email')} /></Field>
        <Field label="WhatsApp" error={errors.whatsapp}>
          <Input value={values.whatsapp} onChange={(e) => set('whatsapp')(formatPhone(e.target.value))} placeholder="(85) 99999-9999" inputMode="tel" />
        </Field>
        <Field label="Vínculo" required error={errors.vinculo}>
          <Select value={values.vinculo} onChange={set('vinculo')} options={VINCULOS_MENTOR} placeholder="Escolha..." />
        </Field>
        <Field label="Área da mentoria" required error={errors.area}><Input value={values.area} onChange={set('area')} placeholder="Ex.: Growth, Produto, Finanças" /></Field>
        <Field label="Status">
          <Select value={values.status} onChange={set('status')} options={[{ id: 'ativo', label: 'Ativo' }, { id: 'inativo', label: 'Inativo' }]} />
        </Field>
        <Field label="Expertises" className="full" hint="Separe por vírgula. Ex.: Go-to-market, SaaS">
          <Input value={values.expertises} onChange={set('expertises')} />
        </Field>
      </div>
    </Modal>
  );
}
