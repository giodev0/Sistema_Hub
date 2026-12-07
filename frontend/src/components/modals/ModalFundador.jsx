import { useRef } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Avatar from '../ui/Avatar';
import { Field, Input } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { required, useForm } from '../../hooks/useForm';
import { formatPhone } from '../../utils/format';
import { imageFileToDataUrl } from '../../utils/csv';

/**
 * Cadastro/edição de founder com foto, e-mail, cargo e celular.
 * A foto é reduzida para 192×192 no navegador. Em produção ela deve ir para o Firebase Storage ou Drive
 * (hoje fica junto do registro).
 */
export default function ModalFundador({ startupId, founder, onClose }) {
  const { create, update, remove, log, startupName } = useData();
  const toast = useToast();
  const fileRef = useRef(null);
  const { values, set, errors, saving, submit } = useForm(
    {
      nome: founder?.nome || '', cargo: founder?.cargo || '', email: founder?.email || '',
      telefone: founder?.telefone ? formatPhone(founder.telefone) : '', foto: founder?.foto || '',
    },
    (v) => ({
      nome: required(v.nome),
      cargo: required(v.cargo),
      email: v.email && !/^\S+@\S+\.\S+$/.test(v.email) ? 'E-mail inválido' : undefined,
      telefone: v.telefone && v.telefone.replace(/\D/g, '').length < 10 ? 'Número incompleto' : undefined,
    }),
  );

  const onPhoto = async (file) => {
    if (!file) return;
    try { set('foto')(await imageFileToDataUrl(file)); } catch { toast('Não foi possível ler a imagem.', 'error'); }
  };

  const save = submit(async (v) => {
    const data = { ...v, telefone: v.telefone.replace(/\D/g, '') };
    if (founder) await update('founders', founder.id, data);
    else await create('founders', { ...data, startupId });
    await log('edicao', `Founder ${v.nome} ${founder ? 'atualizado' : 'adicionado'} em ${startupName(startupId)}`);
    toast('Founder salvo.');
    onClose();
  });

  const del = async () => {
    await remove('founders', founder.id);
    await log('edicao', `Founder ${founder.nome} removido de ${startupName(startupId)}`);
    toast('Founder removido.');
    onClose();
  };

  return (
    <Modal
      title={founder ? 'Editar founder' : 'Adicionar founder'}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <Button type="submit" disabled={saving}>Salvar</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      <div className="photo-picker">
        <Avatar name={values.nome || '?'} src={values.foto} size={88} />
        <div className="stack">
          <div className="row-wrap">
            <Button variant="secondary" size="sm" icon={Camera} onClick={() => fileRef.current?.click()}>{values.foto ? 'Trocar foto' : 'Enviar foto'}</Button>
            {values.foto && <Button variant="ghost" size="sm" onClick={() => set('foto')('')}>Remover foto</Button>}
          </div>
          <small className="muted">JPG ou PNG. A imagem é recortada em formato quadrado.</small>
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files[0])} />
      </div>
      <div className="form-grid">
        <Field label="Nome" required error={errors.nome}><Input value={values.nome} onChange={set('nome')} /></Field>
        <Field label="Cargo" required error={errors.cargo}><Input value={values.cargo} onChange={set('cargo')} placeholder="CEO, CTO, CMO..." /></Field>
        <Field label="E-mail" error={errors.email}><Input type="email" value={values.email} onChange={set('email')} /></Field>
        <Field label="Celular / WhatsApp" error={errors.telefone}>
          <Input value={values.telefone} onChange={(e) => set('telefone')(formatPhone(e.target.value))} placeholder="(85) 99999-9999" inputMode="tel" />
        </Field>
      </div>
      {founder && (
        <button type="button" className="link-btn row danger-link" onClick={del}><Trash2 size={15} /> Remover founder</button>
      )}
    </Modal>
  );
}
