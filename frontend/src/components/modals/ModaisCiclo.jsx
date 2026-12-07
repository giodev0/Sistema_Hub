import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Field, Input, Select, Textarea } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { required, useForm } from '../../hooks/useForm';
import { TIPOS_MARCO } from '../../constants/domain';
import { isValidUrl, todayISO } from '../../utils/format';

const footer = (saving, onClose, label = 'Salvar') => (
  <>
    <Button type="submit" disabled={saving}>{label}</Button>
    <Button variant="secondary" onClick={onClose}>Cancelar</Button>
  </>
);

/** Registrar algo que aconteceu (ou vai acontecer) no ciclo: palestra, evento, IRL, OKR... */
export function ModalMarco({ marco, onClose }) {
  const { ciclo, create, update, remove, log } = useData();
  const toast = useToast();
  const { values, set, errors, saving, submit } = useForm(
    { titulo: marco?.titulo || '', tipo: marco?.tipo || 'palestra', data: marco?.data || todayISO(), descricao: marco?.descricao || '' },
    (v) => ({ titulo: required(v.titulo), data: required(v.data) }),
  );
  const save = submit(async (v) => {
    if (marco) await update('marcos', marco.id, v);
    else await create('marcos', { ...v, cicloId: ciclo.id });
    await log(marco ? 'edicao' : 'cadastro', `Marco do ciclo: ${v.titulo}`);
    toast('Marco salvo.');
    onClose();
  });
  const del = async () => { await remove('marcos', marco.id); toast('Marco removido.'); onClose(); };
  return (
    <Modal title={marco ? 'Editar marco' : 'Adicionar ao ciclo'} onClose={onClose} onSubmit={save} footer={footer(saving, onClose)}>
      <div className="form-grid">
        <Field label="Título" required error={errors.titulo} className="full"><Input value={values.titulo} onChange={set('titulo')} placeholder="Ex.: Palestra com a Unimed sobre inovação em saúde" /></Field>
        <Field label="Tipo"><Select value={values.tipo} onChange={set('tipo')} options={TIPOS_MARCO.filter((t) => t.id !== 'workshop')} /></Field>
        <Field label="Data" required error={errors.data}><Input type="date" value={values.data} onChange={set('data')} /></Field>
        <Field label="Descrição" className="full"><Textarea value={values.descricao} onChange={set('descricao')} placeholder="Palestrante, local, participantes, resultados…" /></Field>
      </div>
      {marco && <button type="button" className="link-btn danger-link" onClick={del}>Remover marco</button>}
    </Modal>
  );
}

export function ModalDemoDay({ onClose }) {
  const { ciclo, update, log } = useData();
  const toast = useToast();
  const dd = ciclo.demoDay || {};
  const { values, set, errors, saving, submit } = useForm(
    { data: dd.data || '', local: dd.local || '', startupsPrevistas: dd.startupsPrevistas ?? '', materialUrl: dd.materialUrl || '' },
    (v) => ({ data: required(v.data), materialUrl: isValidUrl(v.materialUrl) ? undefined : 'Link inválido' }),
  );
  const save = submit(async (v) => {
    await update('ciclos', ciclo.id, { demoDay: { ...v, startupsPrevistas: Number(v.startupsPrevistas) || 0 } });
    await log('edicao', `Demo Day do ciclo ${ciclo.nome} atualizado`);
    toast('Demo Day atualizado.');
    onClose();
  });
  return (
    <Modal title="Editar Demo Day" onClose={onClose} onSubmit={save} footer={footer(saving, onClose)}>
      <div className="form-grid">
        <Field label="Data" required error={errors.data}><Input type="date" value={values.data} onChange={set('data')} /></Field>
        <Field label="Local"><Input value={values.local} onChange={set('local')} /></Field>
        <Field label="Startups previstas"><Input type="number" min="0" value={values.startupsPrevistas} onChange={set('startupsPrevistas')} /></Field>
        <Field label="Material de apresentação (link do Drive)" error={errors.materialUrl}><Input value={values.materialUrl} onChange={set('materialUrl')} placeholder="https://drive.google.com/..." /></Field>
      </div>
    </Modal>
  );
}

export function ModalCiclo({ onClose }) {
  const { db, create, update, log, setCicloId } = useData();
  const toast = useToast();
  const y = new Date().getFullYear();
  const { values, set, errors, saving, submit } = useForm(
    { nome: `${y + 1}-${y + 2}`, inicio: `${y + 1}-08-01`, fim: `${y + 2}-07-31`, atual: false },
    (v) => ({
      nome: required(v.nome) || (db.ciclos.some((c) => c.nome === v.nome) ? 'Já existe um ciclo com esse nome' : undefined),
      inicio: required(v.inicio), fim: required(v.fim) || (v.fim <= v.inicio ? 'O fim deve ser depois do início' : undefined),
    }),
  );
  const save = submit(async (v) => {
    if (v.atual) await Promise.all(db.ciclos.filter((c) => c.atual).map((c) => update('ciclos', c.id, { atual: false })));
    const c = await create('ciclos', { ...v, demoDay: { data: '', local: 'Unifor Hub', startupsPrevistas: 0, materialUrl: '' } });
    await create('marcos', { cicloId: c.id, tipo: 'inicio', titulo: 'Início do ciclo', data: v.inicio, descricao: '' });
    await log('cadastro', `Ciclo ${v.nome} criado`);
    setCicloId(c.id);
    toast(`Ciclo ${v.nome} criado e selecionado.`);
    onClose();
  });
  return (
    <Modal title="Novo ciclo" onClose={onClose} onSubmit={save} size="sm" footer={footer(saving, onClose, 'Criar ciclo')}>
      <Field label="Nome" required error={errors.nome}><Input value={values.nome} onChange={set('nome')} /></Field>
      <div className="form-grid">
        <Field label="Início" required error={errors.inicio}><Input type="date" value={values.inicio} onChange={set('inicio')} /></Field>
        <Field label="Fim" required error={errors.fim}><Input type="date" value={values.fim} onChange={set('fim')} /></Field>
      </div>
      <label className="row"><input type="checkbox" checked={values.atual} onChange={set('atual')} /> Marcar como ciclo atual</label>
    </Modal>
  );
}
