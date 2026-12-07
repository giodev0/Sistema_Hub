import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Field, Input, Select, Textarea } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { required, useForm } from '../../hooks/useForm';
import { RESIDENCIA, TRILHAS } from '../../constants/domain';
import { formatCNPJ, formatCPF, isValidUrl, todayISO } from '../../utils/format';

/** Cadastrar (protótipo 3.2) ou editar startup. No cadastro também cria o primeiro founder. */
export default function ModalStartup({ startup, onClose, onSaved }) {
  const { db, ciclo, create, update, log, inScope } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const editing = Boolean(startup);
  const trilhasPermitidas = TRILHAS.filter((t) => inScope(t.id));
  const responsaveis = db.users.filter((u) => u.status === 'ativo' && u.perfil !== 'coordenador');

  const { values, set, errors, saving, submit } = useForm(
    {
      nome: startup?.nome || '',
      cnpj: startup?.cnpj || '',
      segmento: startup?.segmento || '',
      trilha: startup?.trilha || (trilhasPermitidas.length === 1 ? trilhasPermitidas[0].id : ''),
      dataEntrada: startup?.dataEntrada || todayISO(),
      cicloId: startup?.cicloId || ciclo?.id || '',
      residencia: startup?.residencia || '',
      responsavelId: startup?.responsavelId || (user.perfil === 'analista' ? user.id : ''),
      founderNome: '',
      founderCpf: '',
      driveFolderUrl: startup?.driveFolderUrl || '',
      contratoUrl: startup?.contratoUrl || '',
      descricao: startup?.descricao || '',
    },
    (v) => ({
      nome: required(v.nome),
      segmento: required(v.segmento),
      trilha: required(v.trilha),
      dataEntrada: required(v.dataEntrada),
      cicloId: required(v.cicloId),
      residencia: required(v.residencia),
      founderNome: editing ? undefined : required(v.founderNome),
      founderCpf: editing ? undefined : (required(v.founderCpf) || (v.founderCpf.replace(/\D/g, '').length !== 11 ? 'CPF incompleto' : undefined)),
      cnpj: v.cnpj && v.cnpj.replace(/\D/g, '').length !== 14 ? 'CNPJ incompleto' : undefined,
      driveFolderUrl: isValidUrl(v.driveFolderUrl) ? undefined : 'Link inválido',
      contratoUrl: isValidUrl(v.contratoUrl) ? undefined : 'Link inválido',
    }),
  );

  const save = submit(async (v) => {
    const { founderNome, founderCpf, ...data } = v;
    try {
      if (editing) {
        const saved = await update('startups', startup.id, data);
        await log('edicao', `Dados da startup ${saved.nome} atualizados`);
        toast('Startup atualizada.');
        onSaved?.(saved);
      } else {
        if (db.startups.some((s) => s.nome.trim().toLowerCase() === data.nome.trim().toLowerCase() && s.cicloId === data.cicloId)) {
          toast('Já existe uma startup com esse nome neste ciclo.', 'error');
          return;
        }
        const saved = await create('startups', { ...data, descontinuada: false });
        await create('founders', { startupId: saved.id, nome: founderNome, cpf: founderCpf, cargo: 'Founder', email: '', telefone: '', foto: '' });
        await log('cadastro', `Startup ${saved.nome} cadastrada na trilha`);
        toast('Startup cadastrada.');
        onSaved?.(saved);
      }
      onClose();
    } catch (e) {
      toast(e.message, 'error');
    }
  });

  return (
    <Modal
      title={editing ? 'Editar startup' : 'Cadastrar startup'}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <Button type="submit" disabled={saving}>{saving ? 'Salvando…' : editing ? 'Salvar' : 'Cadastrar'}</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      <div className="form-grid">
        <Field label="Nome da startup" required error={errors.nome}>
          <Input value={values.nome} onChange={set('nome')} placeholder="Ex.: EcoMobi" />
        </Field>
        <Field label="CNPJ" error={errors.cnpj}>
          <Input value={values.cnpj} onChange={(e) => set('cnpj')(formatCNPJ(e.target.value))} placeholder="00.000.000/0000-00" inputMode="numeric" />
        </Field>
        <Field label="Segmento" required error={errors.segmento}>
          <Input value={values.segmento} onChange={set('segmento')} placeholder="Ex.: Mobilidade" />
        </Field>
        <Field label="Trilha" required error={errors.trilha}>
          <Select value={values.trilha} onChange={set('trilha')} options={trilhasPermitidas} placeholder="Escolha..." disabled={editing} />
        </Field>
        <Field label="Data de entrada" required error={errors.dataEntrada}>
          <Input type="date" value={values.dataEntrada} onChange={set('dataEntrada')} />
        </Field>
        <Field label="Ciclo" required error={errors.cicloId}>
          <Select value={values.cicloId} onChange={set('cicloId')} options={db.ciclos.map((c) => ({ id: c.id, label: c.nome }))} placeholder="Escolha..." />
        </Field>
        <Field label="Residência" required error={errors.residencia}>
          <Select value={values.residencia} onChange={set('residencia')} options={RESIDENCIA} placeholder="Escolha..." disabled={editing} />
        </Field>
        {!editing && (
          <>
            <Field label="Founder - Nome" required error={errors.founderNome}>
              <Input value={values.founderNome} onChange={set('founderNome')} />
            </Field>
            <Field label="Founder - CPF" required error={errors.founderCpf}>
              <Input value={values.founderCpf} onChange={(e) => set('founderCpf')(formatCPF(e.target.value))} placeholder="000.000.000-00" inputMode="numeric" />
            </Field>
          </>
        )}
        <Field label="Responsável no Hub">
          <Select value={values.responsavelId} onChange={set('responsavelId')} options={responsaveis.map((u) => ({ id: u.id, label: u.nome }))} placeholder="Escolha..." />
        </Field>
        <Field label="Pasta da startup no Google Drive" error={errors.driveFolderUrl} hint="Cole o link da pasta compartilhada.">
          <Input value={values.driveFolderUrl} onChange={set('driveFolderUrl')} placeholder="https://drive.google.com/..." />
        </Field>
        <Field label="Contrato assinado (link do Drive)" error={errors.contratoUrl} className="full">
          <Input value={values.contratoUrl} onChange={set('contratoUrl')} placeholder="https://drive.google.com/..." />
        </Field>
        <Field label="Descrição" className="full">
          <Textarea value={values.descricao} onChange={set('descricao')} placeholder="O que a startup faz, em uma ou duas frases." />
        </Field>
      </div>
      {editing && <p className="field-hint">Trilha e residência são alteradas pelas ações “Migrar trilha” e “Alterar residência”, que exigem motivo.</p>}
    </Modal>
  );
}
