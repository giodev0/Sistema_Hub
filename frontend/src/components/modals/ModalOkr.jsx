import { Plus, Trash2 } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Field, Input, Select } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { required, useForm } from '../../hooks/useForm';
import { semestreDe, todayISO, uid } from '../../utils/format';

const STATUS = [
  { id: 'em_andamento', label: 'Em andamento' },
  { id: 'atencao', label: 'Atenção' },
  { id: 'concluido', label: 'Concluído' },
];

/** Novo objetivo / revisão de OKR, com key results e progresso (RF24). */
export default function ModalOkr({ startupId, okr, onClose }) {
  const { scoped, create, update, remove, log, startupName } = useData();
  const toast = useToast();
  const { values, set, setValues, errors, saving, submit } = useForm(
    {
      titulo: okr?.titulo || '', responsavel: okr?.responsavel || '', prazo: okr?.prazo || '',
      semestre: okr?.semestre || semestreDe(todayISO()), status: okr?.status || 'em_andamento',
      krs: okr?.krs?.length ? okr.krs : [{ id: uid('kr'), descricao: '', progresso: 0 }],
    },
    (v) => ({
      titulo: required(v.titulo),
      krs: v.krs.some((k) => !k.descricao.trim()) ? 'Descreva todos os key results' : undefined,
    }),
  );

  const setKr = (id, field) => (e) => setValues((s) => ({
    ...s,
    krs: s.krs.map((k) => (k.id === id ? { ...k, [field]: field === 'progresso' ? Math.max(0, Math.min(100, Number(e.target.value) || 0)) : e.target.value } : k)),
  }));

  const save = submit(async (v) => {
    if (okr) {
      await update('okrs', okr.id, v);
    } else {
      const numero = scoped.okrs.filter((o) => o.startupId === startupId && o.semestre === v.semestre).length + 1;
      await create('okrs', { ...v, startupId, numero });
    }
    await log('edicao', `OKR "${v.titulo}" ${okr ? 'revisado' : 'criado'} para ${startupName(startupId || okr.startupId)}`);
    toast('Objetivo salvo.');
    onClose();
  });

  const del = async () => {
    await remove('okrs', okr.id);
    toast('Objetivo removido.');
    onClose();
  };

  return (
    <Modal
      title={okr ? 'Revisar objetivo' : 'Novo objetivo'}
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
        <Field label="Objetivo" required error={errors.titulo} className="full"><Input value={values.titulo} onChange={set('titulo')} /></Field>
        <Field label="Responsável (startup)"><Input value={values.responsavel} onChange={set('responsavel')} /></Field>
        <Field label="Prazo"><Input type="date" value={values.prazo} onChange={set('prazo')} /></Field>
        <Field label="Semestre"><Input value={values.semestre} onChange={set('semestre')} /></Field>
        <Field label="Status"><Select value={values.status} onChange={set('status')} options={STATUS} /></Field>
      </div>
      <div className="stack">
        <p className="field-label">Key results</p>
        {values.krs.map((k, i) => (
          <div key={k.id} className="kr-row">
            <span className="muted">KR{i + 1}</span>
            <Input value={k.descricao} onChange={setKr(k.id, 'descricao')} placeholder="Resultado-chave mensurável" />
            <Input type="number" min="0" max="100" value={k.progresso} onChange={setKr(k.id, 'progresso')} aria-label={`Progresso do KR${i + 1} (%)`} className="kr-progress" />
            <span className="muted">%</span>
            <button type="button" className="icon-btn-plain" aria-label="Remover KR" disabled={values.krs.length === 1}
              onClick={() => setValues((s) => ({ ...s, krs: s.krs.filter((x) => x.id !== k.id) }))}><Trash2 size={16} /></button>
          </div>
        ))}
        {errors.krs && <span className="field-error">{errors.krs}</span>}
        <div><Button variant="ghost" size="sm" icon={Plus} onClick={() => setValues((s) => ({ ...s, krs: [...s.krs, { id: uid('kr'), descricao: '', progresso: 0 }] }))}>Adicionar KR</Button></div>
      </div>
      {okr && <button type="button" className="link-btn row danger-link" onClick={del}><Trash2 size={15} /> Excluir objetivo</button>}
    </Modal>
  );
}
