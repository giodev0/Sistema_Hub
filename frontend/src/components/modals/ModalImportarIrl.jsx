import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Link as LinkIcon } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Tabs from '../ui/Tabs';
import { Field, Input } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { downloadText, parseCSV, readFileAsText, toCSV } from '../../utils/csv';
import { IRL_EIXOS } from '../../constants/domain';
import { semestreDe, todayISO } from '../../utils/format';
import { sheetsCsvUrl } from '../../services/integrations';

// Colunas aceitas (cabeçalhos são normalizados: "Modelo de Negócio" -> modelo_de_negocio)
const COLS = { mercado: ['mercado'], produto: ['produto'], equipe: ['equipe'], modeloNegocio: ['modelo_de_negocio', 'modelo_negocio', 'negocio'], escalabilidade: ['escalabilidade'] };
const pick = (r, keys) => keys.map((k) => r[k]).find((v) => v !== undefined && v !== '');

/**
 * Importar notas de IRL da planilha usada hoje pelas analistas:
 *  - arquivo CSV (exportado do Excel/Planilhas), ou
 *  - link de uma planilha do Google publicada na web / compartilhada por link.
 * Planilhas privadas exigem a Sheets API no backend (pendente).
 */
export default function ModalImportarIrl({ onClose }) {
  const { scoped, create, update, log, settings, update: upd } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('arquivo');
  const [link, setLink] = useState(settings.irlSheetUrl || '');
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  const parse = (text) => {
    const { records } = parseCSV(text);
    const parsed = records.map((r) => {
      const s = scoped.startups.find((x) => x.nome.toLowerCase() === (r.startup || r.nome || '').toLowerCase());
      const scores = Object.fromEntries(Object.entries(COLS).map(([k, keys]) => [k, Number(String(pick(r, keys) ?? '').replace(',', '.'))]));
      const problems = [];
      if (!s) problems.push('startup não encontrada no seu acesso');
      if (Object.values(scores).some((v) => Number.isNaN(v) || v < 0 || v > 10)) problems.push('notas inválidas');
      return { nome: r.startup || r.nome || '(sem nome)', startup: s, scores, semestre: r.semestre || semestreDe(todayISO()), documentoUrl: r.documento || r.link || '', problems };
    });
    setRows(parsed);
  };

  const fromFile = async (file) => { if (file) parse(await readFileAsText(file)); };

  const fromLink = async () => {
    const url = sheetsCsvUrl(link);
    if (!url) { toast('Link do Google Planilhas inválido.', 'error'); return; }
    setLoading(true);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error();
      const text = await res.text();
      if (/^\s*</.test(text)) throw new Error();
      parse(text);
      await upd('settings', settings.id, { irlSheetUrl: link });
    } catch {
      toast('Não foi possível ler a planilha. Verifique se ela está publicada na web (Arquivo > Compartilhar > Publicar na Web, formato CSV).', 'error');
    } finally {
      setLoading(false);
    }
  };

  const template = () => downloadText('modelo_irl.csv', toCSV(
    [{ label: 'startup', value: 'startup' }, { label: 'semestre', value: 'semestre' }, ...IRL_EIXOS.map((e) => ({ label: e.label, value: e.id })), { label: 'documento', value: 'documento' }],
    scoped.startups.map((s) => ({ startup: s.nome, semestre: semestreDe(todayISO()) })),
  ));

  const valid = rows?.filter((r) => !r.problems.length) || [];

  const importar = async () => {
    for (const r of valid) {
      const data = { startupId: r.startup.id, semestre: r.semestre, data: todayISO(), scores: r.scores, observacoes: {}, documentoUrl: r.documentoUrl, origem: 'planilha', autorId: user.id };
      const existente = scoped.irls.find((i) => i.startupId === r.startup.id && i.semestre === r.semestre);
      if (existente) await update('irls', existente.id, data);
      else await create('irls', data);
    }
    await log('importacao', `${valid.length} diagnósticos IRL importados da planilha`);
    toast(`${valid.length} diagnósticos importados.`);
    onClose();
  };

  return (
    <Modal
      title="Importar IRL da planilha"
      onClose={onClose}
      size="lg"
      footer={(
        <>
          <Button onClick={importar} disabled={!valid.length}>Importar{valid.length ? ` (${valid.length})` : ''}</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      <Tabs tabs={[{ id: 'arquivo', label: 'Arquivo CSV' }, { id: 'sheets', label: 'Link do Google Planilhas' }]} active={tab} onChange={setTab} />
      {tab === 'arquivo' ? (
        <div className="stack">
          <p className="muted">No Excel ou no Google Planilhas, use <em>Arquivo › Salvar como / Fazer download › CSV</em>. Colunas: startup, semestre, Mercado, Produto, Equipe, Modelo de negócio, Escalabilidade e (opcional) documento.</p>
          <div className="row-wrap">
            <Button variant="secondary" icon={FileSpreadsheet} onClick={() => fileRef.current?.click()}>Selecionar CSV</Button>
            <button type="button" className="link-btn row" onClick={template}><Download size={15} /> Baixar modelo com as startups</button>
          </div>
          <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => fromFile(e.target.files[0])} />
        </div>
      ) : (
        <div className="stack">
          <Field label="Link da planilha" hint="Funciona com planilhas publicadas na web ou compartilhadas como “qualquer pessoa com o link”.">
            <Input icon={LinkIcon} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/..." />
          </Field>
          <div><Button variant="secondary" onClick={fromLink} disabled={!link || loading}>{loading ? 'Lendo planilha…' : 'Ler planilha'}</Button></div>

        </div>
      )}
      {rows && (
        <div className="import-preview">
          <p><strong>{valid.length}</strong> de {rows.length} linhas prontas.</p>
          <ul>
            {rows.map((r, i) => (
              <li key={i} className={r.problems.length ? 'is-bad' : ''}>
                <span>{r.nome} · {r.semestre}</span>
                <small>{r.problems.length ? r.problems.join(', ') : IRL_EIXOS.map((e) => r.scores[e.id]).join(' / ')}</small>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
