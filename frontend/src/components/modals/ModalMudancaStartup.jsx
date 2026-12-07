import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Field, Select, Textarea } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { required, useForm } from '../../hooks/useForm';
import { RESIDENCIA, TRILHAS, residenciaLabel, trilhaLabel } from '../../constants/domain';

/**
 * Mudanças estruturais com motivo obrigatório (RF10, RF11, RF12):
 *  - tipo "migracao": troca de trilha
 *  - tipo "residencia": residente ⇄ não residente
 *  - tipo "descontinuacao": desliga a startup do programa
 */
export default function ModalMudancaStartup({ startup, tipo, onClose }) {
  const { update, create, log } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const opcoes = tipo === 'migracao'
    ? TRILHAS.filter((t) => t.id !== startup.trilha)
    : RESIDENCIA.filter((r) => r.id !== startup.residencia);

  const { values, set, errors, saving, submit } = useForm(
    { para: tipo === 'descontinuacao' ? 'x' : opcoes[0]?.id || '', motivo: '' },
    (v) => ({ para: required(v.para), motivo: required(v.motivo) }),
  );

  const titles = { migracao: 'Migrar trilha', residencia: 'Alterar residência', descontinuacao: 'Descontinuar startup' };

  const save = submit(async (v) => {
    const base = { startupId: startup.id, tipo, motivo: v.motivo, autorId: user.id, data: new Date().toISOString() };
    if (tipo === 'migracao') {
      await update('startups', startup.id, { trilha: v.para });
      await create('ocorrencias', { ...base, de: startup.trilha, para: v.para });
      await log('migracao', `${startup.nome}: ${trilhaLabel(startup.trilha)} → ${trilhaLabel(v.para)} | Motivo registrado`);
    } else if (tipo === 'residencia') {
      await update('startups', startup.id, { residencia: v.para });
      await create('ocorrencias', { ...base, de: startup.residencia, para: v.para });
      await log('edicao', `${startup.nome}: ${residenciaLabel(startup.residencia)} → ${residenciaLabel(v.para)}`);
    } else {
      await update('startups', startup.id, { descontinuada: true });
      await create('ocorrencias', base);
      await log('advertencia', `${startup.nome} descontinuada do programa | Motivo registrado`);
    }
    toast(`${titles[tipo]}: alteração registrada.`);
    onClose();
  });

  return (
    <Modal
      title={titles[tipo]}
      onClose={onClose}
      onSubmit={save}
      size="sm"
      footer={(
        <>
          <Button type="submit" variant={tipo === 'descontinuacao' ? 'danger' : 'primary'} disabled={saving}>Confirmar</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      {tipo === 'migracao' && (
        <Field label={`Nova trilha (atual: ${trilhaLabel(startup.trilha)})`} required error={errors.para}>
          <Select value={values.para} onChange={set('para')} options={opcoes} />
        </Field>
      )}
      {tipo === 'residencia' && (
        <Field label={`Nova condição (atual: ${residenciaLabel(startup.residencia)})`} required error={errors.para}>
          <Select value={values.para} onChange={set('para')} options={opcoes} />
        </Field>
      )}
      {tipo === 'descontinuacao' && (
        <p className="confirm-text">A startup <strong>{startup.nome}</strong> deixará de aparecer nos indicadores do ciclo. O histórico é mantido.</p>
      )}
      <Field label="Motivo" required error={errors.motivo}>
        <Textarea value={values.motivo} onChange={set('motivo')} />
      </Field>
    </Modal>
  );
}
