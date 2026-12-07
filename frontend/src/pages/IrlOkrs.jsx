import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, FileSpreadsheet } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import FilterBar from '../components/ui/FilterBar';
import { Select } from '../components/ui/Field';
import IrlRadar from '../components/charts/IrlRadar';
import IrlEvolution from '../components/charts/IrlEvolution';
import OkrList from '../components/OkrList';
import ModalIrl from '../components/modals/ModalIrl';
import ModalImportarIrl from '../components/modals/ModalImportarIrl';
import ModalOkr from '../components/modals/ModalOkr';
import { useData } from '../contexts/DataContext';
import { IRL_EIXOS, TRILHAS, trilhaLabel } from '../constants/domain';
import { notaIrl, irlsDaStartup, progressoOkrs } from '../utils/metrics';
import { formatDate, semestreDe, todayISO } from '../utils/format';

export default function IrlOkrs() {
  const { scoped, inScope } = useData();
  const [trilha, setTrilha] = useState('');
  const lista = scoped.startups.filter((s) => !s.descontinuada && (!trilha || s.trilha === trilha)).sort((a, b) => a.nome.localeCompare(b.nome));
  const [startupId, setStartupId] = useState('');
  // Sem seleção explícita, abre a primeira startup que já tem diagnóstico
  const sel = lista.find((s) => s.id === startupId) || lista.find((s) => scoped.irls.some((i) => i.startupId === s.id)) || lista[0];
  const [modal, setModal] = useState(null);
  const semestre = semestreDe(todayISO());

  const irls = useMemo(() => (sel ? irlsDaStartup(scoped.irls, sel.id) : []), [sel, scoped.irls]);
  const atual = irls[irls.length - 1];
  const anterior = irls[irls.length - 2];
  const delta = atual && anterior ? notaIrl(atual) - notaIrl(anterior) : null;
  const okrs = sel ? scoped.okrs.filter((o) => o.startupId === sel.id && o.semestre === semestre).sort((a, b) => a.numero - b.numero) : [];
  const prog = progressoOkrs(okrs);

  const panorama = lista.map((s) => {
    const l = irlsDaStartup(scoped.irls, s.id);
    const ultimo = l[l.length - 1];
    return { s, ultimo, aplicado: l.some((i) => i.semestre === semestre) };
  });
  const pendentes = panorama.filter((p) => !p.aplicado).length;

  return (
    <>
      <PageHeader
        title="IRLs e OKRs"
        subtitle="Acompanhamento de maturidade e objetivos por startup."
        actions={(
          <>
            <Button variant="secondary" icon={FileSpreadsheet} onClick={() => setModal('import')}>Importar da planilha</Button>
            <Button onClick={() => setModal('irl')} disabled={!sel}>+ Aplicar IRL</Button>
          </>
        )}
      />
      <FilterBar count={`${pendentes} de ${lista.length} pendentes em ${semestre}`}>
        <Select value={trilha} onChange={(e) => { setTrilha(e.target.value); setStartupId(''); }} options={TRILHAS.filter((t) => inScope(t.id))} placeholder="Todas as trilhas" aria-label="Filtrar por trilha" />
        <Select value={sel?.id || ''} onChange={(e) => setStartupId(e.target.value)} options={lista.map((s) => ({ id: s.id, label: s.nome }))} aria-label="Startup" className="wide-select" />
      </FilterBar>

      {!sel ? <Panel><EmptyState title="Nenhuma startup nesta seleção" /></Panel> : (
        <>
          <div className="dash-row dash-row-even aligned-panels">
            <Panel
              title={`Diagnóstico IRL | ${sel.nome}`}
              subtitle={atual ? `Semestre ${atual.semestre} | Pontuação geral ${notaIrl(atual)} | ${atual.origem === 'planilha' ? 'importado da planilha' : 'lançado manualmente'}` : 'Sem diagnóstico registrado'}
              actions={(
                <>
                  {delta !== null && <Badge tone={delta >= 0 ? 'success' : 'danger'} size="sm">{delta >= 0 ? '+' : ''}{delta.toFixed(1)}</Badge>}
                  {atual?.documentoUrl && <Button variant="ghost" size="sm" icon={ExternalLink} href={atual.documentoUrl}>Documento</Button>}
                  {atual && <Button variant="secondary" size="sm" onClick={() => setModal({ edit: atual })}>Editar notas</Button>}
                </>
              )}
            >
              {atual ? (
                <div className="irl-diag">
                  <IrlRadar irl={atual} anterior={anterior} height={300} />
                  <ul className="irl-axis-list">
                    {IRL_EIXOS.map((e) => (
                      <li key={e.id}>
                        <span>{e.label}</span>
                        <strong>{Number(atual.scores[e.id]).toFixed(1)}</strong>
                        {atual.observacoes?.[e.id] && <small>{atual.observacoes[e.id]}</small>}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <EmptyState title="Ainda sem IRL" action={<Button size="sm" onClick={() => setModal('irl')}>Aplicar IRL</Button>}>
                  Lance as notas de cada eixo ou importe da planilha.
                </EmptyState>
              )}
            </Panel>
            <Panel title="Evolução histórica do IRL" subtitle="Comparativo semestral">
              {irls.length ? <IrlEvolution irls={irls} /> : <EmptyState title="Sem histórico" />}
            </Panel>
          </div>

          <Panel
            title={`OKRs | ${sel.nome} | ${semestre}`}
            subtitle={okrs.length ? `${okrs.length} objetivos ativos | ${Math.round(prog ?? 0)}% de progresso médio` : 'Nenhum objetivo no semestre'}
            actions={<Button variant="secondary" size="sm" onClick={() => setModal('okr')}>+ Novo objetivo</Button>}
            className="mt-24"
          >
            <OkrList okrs={okrs} startupId={sel.id} />
          </Panel>
        </>
      )}

      <Panel title={`Panorama do semestre ${semestre}`} subtitle="Situação do diagnóstico IRL de cada startup" flush className="mt-24">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Startup</th><th>Trilha</th><th>Último diagnóstico</th><th>IRL</th><th>{semestre}</th><th /></tr></thead>
            <tbody>
              {panorama.map(({ s, ultimo, aplicado }) => (
                <tr key={s.id}>
                  <td><Link to={`/startups/${s.id}`} className="strong">{s.nome}</Link></td>
                  <td>{trilhaLabel(s.trilha)}</td>
                  <td>{ultimo ? `${ultimo.semestre} (${formatDate(ultimo.data)})` : '—'}</td>
                  <td className="strong">{ultimo ? notaIrl(ultimo).toFixed(1) : '—'}</td>
                  <td><Badge tone={aplicado ? 'success' : 'warning'} size="sm">{aplicado ? 'Aplicado' : 'Pendente'}</Badge></td>
                  <td><Button variant="ghost" size="sm" onClick={() => { setStartupId(s.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Ver</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {modal === 'irl' && <ModalIrl startupId={sel?.id} onClose={() => setModal(null)} />}
      {modal?.edit && <ModalIrl irl={modal.edit} onClose={() => setModal(null)} />}
      {modal === 'import' && <ModalImportarIrl onClose={() => setModal(null)} />}
      {modal === 'okr' && <ModalOkr startupId={sel?.id} onClose={() => setModal(null)} />}
    </>
  );
}
