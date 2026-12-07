import { useId, useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Field, Input, Select } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { DATA_SOURCE } from '../../config/env';
import { required, useForm } from '../../hooks/useForm';
import { listDriveFiles } from '../../services/repositories';
import { TIPOS_DOCUMENTO } from '../../constants/domain';
import { isValidUrl } from '../../utils/format';

/**
 * Vincular documento do Google Drive ao índice (o arquivo continua no Drive — sem duplicar armazenamento).
 * Quando o tipo é "contrato", o link também passa a ser o contrato assinado exibido no perfil da startup.
 */
export default function ModalDocumento({ startupId, tipo, document: doc, onClose }) {
  const { scoped, settings, create, update, log, startupName } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const driveSelectId = useId();
  const [driveFiles, setDriveFiles] = useState(null);
  const [nextPage, setNextPage] = useState(null);
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState('');
  const canBrowseDrive = !doc && user?.perfil === 'coordenador' && DATA_SOURCE === 'http' && settings.hubDriveUrl;
  const { values, set, errors, saving, submit } = useForm(
    {
      nome: doc?.nome || '', startupId: doc?.startupId ?? startupId ?? '', tipo: doc?.tipo || tipo || '',
      url: doc?.url || '',
    },
    (v) => ({
      nome: required(v.nome), tipo: required(v.tipo),
      url: required(v.url) || (isValidUrl(v.url) ? undefined : 'Link inválido'),
    }),
  );

  const loadDrive = async () => {
    setLoadingDrive(true);
    setDriveError('');
    try {
      const { files, nextPageToken } = await listDriveFiles(nextPage);
      setDriveFiles((current) => [...(current ?? []), ...files]);
      setNextPage(nextPageToken);
    } catch (error) {
      setDriveError(error.message);
    } finally {
      setLoadingDrive(false);
    }
  };

  const selectDriveFile = (event) => {
    const file = driveFiles.find(({ id }) => id === event.target.value);
    if (!file) return;
    set('nome')(file.name);
    set('url')(file.webViewLink);
  };

  const save = submit(async (v) => {
    const data = { ...v, startupId: v.startupId || null, responsavelId: user.id, atualizadoEm: new Date().toISOString() };
    if (doc) await update('documents', doc.id, data);
    else await create('documents', { ...data, arquivado: false });
    if (v.tipo === 'contrato' && v.startupId) await update('startups', v.startupId, { contratoUrl: v.url });
    await log(doc ? 'edicao' : 'cadastro', `Documento "${v.nome}" vinculado${v.startupId ? ` a ${startupName(v.startupId)}` : ''}`);
    toast('Documento vinculado.');
    onClose();
  });

  return (
    <Modal
      title={doc ? 'Editar documento' : 'Vincular documento do Drive'}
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
        {canBrowseDrive && (
          <Field label={driveFiles?.length ? 'Arquivos na pasta do Hub' : undefined} htmlFor={driveSelectId} className="full" error={driveError}>
            {driveFiles?.length > 0 && (
              <Select id={driveSelectId} value={driveFiles.find((file) => file.webViewLink === values.url)?.id ?? ''}
                options={driveFiles.map(({ id, name }) => ({ id, label: name }))} placeholder="Escolha um arquivo" onChange={selectDriveFile} />
            )}
            {(driveFiles === null || nextPage) && (
              <div>
                <Button variant="secondary" size="sm" disabled={loadingDrive} onClick={loadDrive}>
                  {loadingDrive ? 'Buscando…' : nextPage ? 'Carregar mais arquivos' : 'Buscar arquivos no Drive'}
                </Button>
              </div>
            )}
            {driveFiles?.length === 0 && !nextPage && <span role="status">Nenhum arquivo encontrado na pasta.</span>}
          </Field>
        )}
        <Field label="Nome do arquivo" required error={errors.nome} className="full"><Input value={values.nome} onChange={set('nome')} placeholder="Ex.: Ata_Checkpoint_2026-10-15" /></Field>
        <Field label="Startup">
          <Select value={values.startupId} onChange={set('startupId')} options={scoped.startups.map((s) => ({ id: s.id, label: s.nome }))} placeholder="Documento geral do Hub" disabled={Boolean(startupId)} />
        </Field>
        <Field label="Tipo" required error={errors.tipo}><Select value={values.tipo} onChange={set('tipo')} options={TIPOS_DOCUMENTO} placeholder="Escolha..." /></Field>
        <Field label="Link no Google Drive" required error={errors.url} className="full">
          <Input value={values.url} onChange={set('url')} placeholder="https://drive.google.com/file/d/..." />
        </Field>
      </div>

    </Modal>
  );
}
