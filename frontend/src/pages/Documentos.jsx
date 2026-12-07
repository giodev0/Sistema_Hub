import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, ArchiveRestore, ExternalLink, FolderOpen, Search } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import FilterBar from '../components/ui/FilterBar';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';

import { Field, Input, Select } from '../components/ui/Field';
import ModalDocumento from '../components/modals/ModalDocumento';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { usePermissions } from '../hooks/usePermissions';
import { TIPOS_DOCUMENTO, TRILHAS, tipoDocLabel } from '../constants/domain';
import { formatDateTime, isValidUrl } from '../utils/format';

function ModalPastaDrive({ onClose }) {
  const { settings, update, log } = useData();
  const toast = useToast();
  const [url, setUrl] = useState(settings.hubDriveUrl || '');
  const valid = isValidUrl(url);
  const save = async () => {
    await update('settings', settings.id, { hubDriveUrl: url });
    await log('edicao', 'Link da pasta do Drive do Hub atualizado');
    toast('Pasta do Drive salva.');
    onClose();
  };
  return (
    <Modal title="Pasta do Drive do Hub" onClose={onClose} onSubmit={save} size="sm"
      footer={<><Button type="submit" disabled={!url || !valid}>Salvar</Button><Button variant="secondary" onClick={onClose}>Cancelar</Button></>}>
      <Field label="Link da pasta principal" error={valid ? undefined : 'Link inválido'}>
        <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://drive.google.com/drive/folders/..." />
      </Field>
    </Modal>
  );
}

/**
 * Índice de documentos do Google Drive (sem duplicar armazenamento).
 * Nada é apagado: documentos substituídos podem ser arquivados e continuam no histórico.
 */
export default function Documentos() {
  const { scoped, settings, startupName, userName, update, log, inScope, db } = useData();
  const { canEditHubSettings } = usePermissions();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [trilha, setTrilha] = useState('');
  const [tipo, setTipo] = useState('');
  const [arquivados, setArquivados] = useState(false);
  const [modal, setModal] = useState(null);

  const trilhaDe = (startupId) => db.startups.find((s) => s.id === startupId)?.trilha;
  const list = scoped.documents.filter((d) => {
    const t = q.trim().toLowerCase();
    const matchQ = !t || d.nome.toLowerCase().includes(t) || (d.startupId && startupName(d.startupId).toLowerCase().includes(t));
    return matchQ && (!trilha || trilhaDe(d.startupId) === trilha) && (!tipo || d.tipo === tipo) && (arquivados || !d.arquivado);
  }).sort((a, b) => (a.atualizadoEm < b.atualizadoEm ? 1 : -1));

  const toggleArchive = async (d) => {
    await update('documents', d.id, { arquivado: !d.arquivado });
    await log('edicao', `Documento "${d.nome}" ${d.arquivado ? 'restaurado' : 'arquivado'}`);
    toast(d.arquivado ? 'Documento restaurado.' : 'Documento arquivado (continua no histórico).');
  };

  const abrirDrive = () => {
    if (settings.hubDriveUrl) window.open(settings.hubDriveUrl, '_blank', 'noopener');
    else if (canEditHubSettings) setModal({ type: 'drive' });
    else toast('O coordenador ainda não configurou a pasta do Drive do Hub.', 'error');
  };

  return (
    <>
      <PageHeader
        title="Documentos"
        subtitle="Índice de arquivos vinculados ao Google Drive sem duplicar armazenamento."
        actions={(
          <>
            <Button variant="secondary" icon={FolderOpen} onClick={abrirDrive}>Abrir Drive do Hub</Button>
            <Button onClick={() => setModal({ type: 'doc' })}>+ Vincular documento</Button>
          </>
        )}
      />
      <FilterBar count={`${list.length} ${list.length === 1 ? 'resultado' : 'resultados'}`}>
        <Input icon={Search} placeholder="Buscar documento ou startup" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar documentos" />
        <Select value={trilha} onChange={(e) => setTrilha(e.target.value)} options={TRILHAS.filter((t) => inScope(t.id))} placeholder="Todas as trilhas" aria-label="Trilha" />
        <Select value={tipo} onChange={(e) => setTipo(e.target.value)} options={TIPOS_DOCUMENTO} placeholder="Todos os tipos" aria-label="Tipo" />
        <label className="row small"><input type="checkbox" checked={arquivados} onChange={(e) => setArquivados(e.target.checked)} /> Mostrar arquivados</label>
      </FilterBar>

      <Panel flush>
        {list.length === 0 ? <EmptyState title="Nenhum documento encontrado" /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Documento</th><th>Startup</th><th>Tipo</th><th>Atualizado</th><th>Responsável</th><th /></tr></thead>
              <tbody>
                {list.map((d) => (
                  <tr key={d.id} className={d.arquivado ? 'is-archived' : ''}>
                    <td className="strong doc-name">{d.nome}{d.arquivado && <Badge tone="neutral" size="sm">Arquivado</Badge>}</td>
                    <td>{d.startupId ? <Link to={`/startups/${d.startupId}`}>{startupName(d.startupId)}</Link> : <span className="muted">Hub (geral)</span>}</td>
                    <td><Badge size="sm">{tipoDocLabel(d.tipo)}</Badge></td>
                    <td className="nowrap">{formatDateTime(d.atualizadoEm)}</td>
                    <td>{userName(d.responsavelId)}</td>
                    <td>
                      <div className="row-actions">
                        <Button variant="secondary" size="sm" icon={ExternalLink} href={d.url}>Abrir no Drive</Button>
                        <button className="icon-btn icon-btn-sm" title={d.arquivado ? 'Restaurar' : 'Arquivar'} aria-label={d.arquivado ? 'Restaurar' : 'Arquivar'} onClick={() => toggleArchive(d)}>
                          {d.arquivado ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <div className="mt-24 row-wrap">

        {canEditHubSettings && <button className="link-btn" onClick={() => setModal({ type: 'drive' })}>Alterar pasta do Drive do Hub</button>}
      </div>

      {modal?.type === 'doc' && <ModalDocumento onClose={() => setModal(null)} />}
      {modal?.type === 'drive' && <ModalPastaDrive onClose={() => setModal(null)} />}
    </>
  );
}
