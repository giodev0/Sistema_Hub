import Modal from '../ui/Modal';
import Button from '../ui/Button';
import IrlRadar from '../charts/IrlRadar';
import { Field, Input, Select } from '../ui/Field';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { required, useForm } from '../../hooks/useForm';
import { IRL_EIXOS } from '../../constants/domain';
import { isValidUrl, semestreDe, todayISO } from '../../utils/format';
import { notaIrl } from '../../utils/metrics';

/**
 * Aplicar IRL de forma manual: a analista dá a nota de cada eixo (0 a 10), como faz hoje na planilha.
 * O gráfico de teia é atualizado em tempo real enquanto as notas são digitadas.
 */
export default function ModalIrl({ startupId, irl, onClose }) {
  const { scoped, create, update, log, startupName } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const initialScores = Object.fromEntries(IRL_EIXOS.map((e) => [e.id, irl?.scores?.[e.id] ?? '']));
  const { values, set, setValues, errors, saving, submit } = useForm(
    {
      startupId: irl?.startupId || startupId || '',
      semestre: irl?.semestre || semestreDe(todayISO()),
      data: irl?.data || todayISO(),
      documentoUrl: irl?.documentoUrl || '',
      scores: initialScores,
      observacoes: irl?.observacoes || {},
    },
    (v) => ({
      startupId: required(v.startupId),
      semestre: /^\d{4}\.[12]$/.test(v.semestre) ? undefined : 'Use o formato 2026.2',
      scores: IRL_EIXOS.some((e) => v.scores[e.id] === '' || Number(v.scores[e.id]) < 0 || Number(v.scores[e.id]) > 10)
        ? 'Preencha todas as notas entre 0 e 10' : undefined,
      documentoUrl: isValidUrl(v.documentoUrl) ? undefined : 'Link inválido',
    }),
  );

  const setScore = (id) => (e) => {
    const raw = e.target.value.replace(',', '.');
    setValues((s) => ({ ...s, scores: { ...s.scores, [id]: raw } }));
  };
  const setObs = (id) => (e) => setValues((s) => ({ ...s, observacoes: { ...s.observacoes, [id]: e.target.value } }));

  const numericScores = Object.fromEntries(IRL_EIXOS.map((e) => [e.id, Number(values.scores[e.id]) || 0]));
  const preview = { scores: numericScores, semestre: values.semestre };

  const save = submit(async (v) => {
    const data = { ...v, scores: numericScores, origem: 'manual', autorId: user.id };
    const existente = irl || scoped.irls.find((i) => i.startupId === v.startupId && i.semestre === v.semestre);
    if (existente) await update('irls', existente.id, data);
    else await create('irls', data);
    await log('edicao', `IRL ${v.semestre} de ${startupName(v.startupId)} registrado: ${notaIrl(data)}`);
    toast(existente ? 'Diagnóstico IRL atualizado.' : 'Diagnóstico IRL registrado.');
    onClose();
  });

  return (
    <Modal
      title={irl ? 'Editar diagnóstico IRL' : 'Aplicar IRL'}
      onClose={onClose}
      onSubmit={save}
      size="lg"
      footer={(
        <>
          <Button type="submit" disabled={saving}>Salvar diagnóstico</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      <div className="form-grid">
        <Field label="Startup" required error={errors.startupId}>
          <Select value={values.startupId} onChange={set('startupId')} options={scoped.startups.map((s) => ({ id: s.id, label: s.nome }))} placeholder="Escolha..." disabled={Boolean(startupId || irl)} />
        </Field>
        <div className="form-grid">
          <Field label="Semestre" required error={errors.semestre}><Input value={values.semestre} onChange={set('semestre')} placeholder="2026.2" /></Field>
          <Field label="Data da aplicação"><Input type="date" value={values.data} onChange={set('data')} /></Field>
        </div>
      </div>
      <div className="irl-editor">
        <div className="irl-scores">
          {IRL_EIXOS.map((e) => (
            <div key={e.id} className="irl-score-row">
              <label htmlFor={`irl-${e.id}`}>{e.label}</label>
              <input
                type="range" min="0" max="10" step="0.1" aria-label={`${e.label} (controle deslizante)`}
                value={Number(values.scores[e.id]) || 0} onChange={setScore(e.id)}
              />
              <Input id={`irl-${e.id}`} className="score-input" inputMode="decimal" value={values.scores[e.id]} onChange={setScore(e.id)} placeholder="0–10" />
              <Input className="obs-input" value={values.observacoes[e.id] || ''} onChange={setObs(e.id)} placeholder="Observação (opcional)" />
            </div>
          ))}
          {errors.scores && <span className="field-error">{errors.scores}</span>}
        </div>
        <div className="irl-preview">
          <p className="muted small">Pré-visualização</p>
          <strong className="irl-total">{notaIrl(preview) ?? '—'}</strong>
          <IrlRadar irl={preview} height={260} />
        </div>
      </div>
      <Field label="Documento do diagnóstico (Google Drive)" error={errors.documentoUrl} hint="Link da planilha ou PDF do IRL desta startup — aparece no perfil dela.">
        <Input value={values.documentoUrl} onChange={set('documentoUrl')} placeholder="https://docs.google.com/spreadsheets/..." />
      </Field>
    </Modal>
  );
}
