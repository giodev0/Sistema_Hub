import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { downloadText, parseCSV, readFileAsText, toCSV } from '../../utils/csv';
import { RESIDENCIA, TRILHAS } from '../../constants/domain';
import { formatCNPJ, parseDate, toISODate, todayISO } from '../../utils/format';

const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');

function identificarTrilha(v) {
  const n = norm(v);
  return TRILHAS.find((t) => norm(t.label) === n || norm(t.id) === n)?.id;
}
function identificarResidencia(v) {
  const n = norm(v);
  if (!n) return undefined;
  return n.startsWith('nao') ? 'nao_residente' : RESIDENCIA[0].id;
}
function converterData(v) {
  if (!v) return todayISO();
  const br = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  const d = parseDate(v);
  return d && !Number.isNaN(d.getTime()) ? toISODate(d) : todayISO();
}

/** Importar CSV de startups aprovadas (ponte do V1 enquanto o processo seletivo não está no sistema). */
export default function ModalImportarStartups({ onClose }) {
  const { db, ciclo, create, log, inScope } = useData();
  const toast = useToast();
  const input = useRef(null);
  const [rows, setRows] = useState(null);
  const [fileName, setFileName] = useState('');
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    setFileName(file.name);
    const { records } = parseCSV(await readFileAsText(file));
    const parsed = records.map((r) => {
      const trilha = identificarTrilha(r.trilha);
      const residencia = identificarResidencia(r.residencia);
      const problems = [];
      if (!r.nome) problems.push('sem nome');
      if (!trilha) problems.push('trilha inválida');
      else if (!inScope(trilha)) problems.push('trilha fora do seu acesso');
      if (!residencia) problems.push('residência inválida');
      if (db.startups.some((s) => s.nome.toLowerCase() === (r.nome || '').toLowerCase() && s.cicloId === ciclo?.id)) problems.push('já cadastrada');
      return {
        data: {
          nome: r.nome, cnpj: r.cnpj ? formatCNPJ(r.cnpj) : '', segmento: r.segmento || '', trilha, residencia,
          dataEntrada: converterData(r.data_de_entrada || r.data_entrada),
          cicloId: ciclo?.id, descontinuada: false, driveFolderUrl: '', contratoUrl: '', descricao: '', responsavelId: '',
        },
        founder: r.founder_nome || r.founder ? { nome: r.founder_nome || r.founder, email: r.founder_email || '', telefone: r.founder_telefone || '' } : null,
        problems,
      };
    });
    setRows(parsed);
  };

  const template = () => downloadText('modelo_importacao_startups.csv', toCSV(
    ['nome', 'cnpj', 'segmento', 'trilha', 'residencia', 'data_de_entrada', 'founder_nome', 'founder_email', 'founder_telefone'].map((c) => ({ label: c, value: c })),
    [{ nome: 'Startup Exemplo', cnpj: '', segmento: 'Edtech', trilha: 'Pré-Aceleração', residencia: 'Residente', data_de_entrada: '12/08/2026', founder_nome: 'Nome do founder', founder_email: 'founder@exemplo.com', founder_telefone: '85999999999' }],
  ));

  const valid = rows?.filter((r) => !r.problems.length) || [];

  const importar = async () => {
    setSaving(true);
    try {
      for (const r of valid) {
        const s = await create('startups', r.data);
        if (r.founder) await create('founders', { startupId: s.id, cargo: 'Founder', foto: '', ...r.founder });
      }
      await log('importacao', `${valid.length} startups importadas via CSV (${fileName})`);
      toast(`${valid.length} startups importadas.`);
      onClose();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Importar arquivo CSV"
      onClose={onClose}
      footer={(
        <>
          <Button onClick={importar} disabled={!valid.length || saving}>{saving ? 'Importando…' : `Importar${valid.length ? ` (${valid.length})` : ''}`}</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      <div
        className={`dropzone ${dragging ? 'is-dragging' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
      >
        <Upload size={26} />
        <strong>Arraste o arquivo até aqui</strong>
        <span>ou selecione-o a partir do seu computador:</span>
        <Button variant="secondary" onClick={() => input.current?.click()}>Selecionar arquivo</Button>
        <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={(e) => handleFile(e.target.files[0])} />
        {fileName && <small>{fileName}</small>}
      </div>
      <button type="button" className="link-btn row" onClick={template}><Download size={15} /> Baixar modelo de planilha (CSV)</button>
      {rows && (
        <div className="import-preview">
          <p><strong>{valid.length}</strong> de {rows.length} linhas prontas para importar.</p>
          <ul>
            {rows.map((r, i) => (
              <li key={i} className={r.problems.length ? 'is-bad' : ''}>
                <span>{r.data.nome || `(linha ${i + 2})`}</span>
                <small>{r.problems.length ? r.problems.join(', ') : 'ok'}</small>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
