import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { CheckGroup, Field, Input, Select } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { required, useForm } from '../../hooks/useForm';
import { DEMO_MODE, isInstitutionalEmail } from '../../config/env';
import { PERFIS, TRILHAS, perfilLabel } from '../../constants/domain';

/**
 * Novo usuário interno (protótipo 10.2) — apenas o coordenador acessa esta tela.
 * O perfil define as permissões; as trilhas definem quais startups a pessoa enxerga.
 */
export default function ModalUsuario({ userRecord, onClose }) {
  const { db, create, update, log } = useData();
  const toast = useToast();
  const { values, set, setValues, errors, saving, submit } = useForm(
    {
      nome: userRecord?.nome || '', email: userRecord?.email || '', perfil: userRecord?.perfil || '',
      trilhas: userRecord?.trilhas || [], status: userRecord?.status || 'ativo',
    },
    (v) => ({
      nome: required(v.nome),
      email: required(v.email)
        || (!isInstitutionalEmail(v.email) ? 'Use um e-mail institucional da Unifor' : undefined)
        || (db.users.some((u) => u.email.toLowerCase() === v.email.trim().toLowerCase() && u.id !== userRecord?.id) ? 'E-mail já cadastrado' : undefined),
      perfil: required(v.perfil),
      trilhas: v.perfil !== 'coordenador' && !v.trilhas.length ? 'Escolha ao menos uma trilha' : undefined,
    }),
  );

  const onPerfil = (e) => {
    const perfil = e.target.value;
    setValues((s) => ({ ...s, perfil, trilhas: perfil === 'coordenador' ? TRILHAS.map((t) => t.id) : s.trilhas }));
  };

  const save = submit(async (v) => {
    const data = { ...v, email: v.email.trim().toLowerCase() };
    if (userRecord) await update('users', userRecord.id, data);
    else await create('users', { ...data, ultimoAcesso: null });
    await log('usuario', `${userRecord ? 'Usuário atualizado' : 'Novo usuário'}: ${v.nome} (${perfilLabel(v.perfil)})`);
    toast(userRecord ? 'Usuário atualizado.' : 'Usuário criado.');
    onClose();
  });

  return (
    <Modal
      title={userRecord ? 'Editar usuário interno' : 'Novo usuário interno'}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <Button type="submit" disabled={saving}>{userRecord ? 'Salvar' : 'Criar usuário'}</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      <Field label="Nome" required error={errors.nome}><Input value={values.nome} onChange={set('nome')} /></Field>
      <Field label="E-mail institucional" required error={errors.email}><Input type="email" value={values.email} onChange={set('email')} placeholder="nome.sobrenome@unifor.br" /></Field>
      <div className="form-grid">
        <Field label="Perfil" required error={errors.perfil}><Select value={values.perfil} onChange={onPerfil} options={PERFIS} placeholder="Escolha..." /></Field>
        {userRecord && (
          <Field label="Status"><Select value={values.status} onChange={set('status')} options={[{ id: 'ativo', label: 'Ativo' }, { id: 'inativo', label: 'Inativo' }]} /></Field>
        )}
      </div>
      <Field label="Trilhas de atuação" required error={errors.trilhas} hint={values.perfil === 'coordenador' ? 'O coordenador acessa todas as trilhas.' : 'A pessoa só verá as startups dessas trilhas.'}>
        <CheckGroup options={TRILHAS} value={values.trilhas} onChange={set('trilhas')} disabled={values.perfil === 'coordenador'} />
      </Field>
      {!DEMO_MODE && !userRecord && (
        <p className="field-hint">A pessoa entra com a conta Google institucional. Para login por e-mail e senha, crie a conta também no Firebase Authentication.</p>
      )}
    </Modal>
  );
}
