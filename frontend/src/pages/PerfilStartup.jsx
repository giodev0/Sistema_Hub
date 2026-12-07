import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRightLeft, Ban, Calendar, ExternalLink, FileText, FolderOpen, Mail, MessageCircle, Pencil,
  Phone, Plus, Search, Target, TriangleAlert, UserPlus,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import Tabs from '../components/ui/Tabs';
import ProgressBar from '../components/ui/ProgressBar';
import IconCircle from '../components/ui/IconCircle';
import EmptyState from '../components/ui/EmptyState';
import DateTile from '../components/ui/DateTile';
import { Input } from '../components/ui/Field';
import IrlRadar from '../components/charts/IrlRadar';
import IrlEvolution from '../components/charts/IrlEvolution';
import OkrList from '../components/OkrList';
import ModalStartup from '../components/modals/ModalStartup';
import ModalAdvertencia from '../components/modals/ModalAdvertencia';
import ModalCheckpoint from '../components/modals/ModalCheckpoint';
import ModalAta from '../components/modals/ModalAta';
import ModalFundador from '../components/modals/ModalFundador';
import ModalIrl from '../components/modals/ModalIrl';
import ModalOkr from '../components/modals/ModalOkr';
import ModalDocumento from '../components/modals/ModalDocumento';
import ModalMudancaStartup from '../components/modals/ModalMudancaStartup';
import { useData } from '../contexts/DataContext';
import { IRL_EIXOS, STATUS_STARTUP, residenciaLabel, tipoDocLabel, trilhaLabel } from '../constants/domain';
import {
  alertaFaltas, frequenciaWorkshops, notaIrl, irlsDaStartup, mesesDecorridos, mesmoMes, progressoOkrs, statusStartup,
} from '../utils/metrics';
import { formatDate, formatDateTime, formatPhone, semestreDe, todayISO, whatsappLink } from '../utils/format';

const CK_STATUS = {
  agendado: { label: 'Agendado', tone: 'blue' },
  concluido: { label: 'Concluído', tone: 'success' },
  falta: { label: 'Falta', tone: 'danger' },
};

function InfoCard({ label, value }) {
  return (
    <div className="info-card">
      <span>{label}</span>
      <strong>{value || '—'}</strong>
    </div>
  );
}

export default function PerfilStartup() {
  const { id } = useParams();
  const { scoped, ciclo, userName, db } = useData();
  const [tab, setTab] = useState('resumo');
  const [modal, setModal] = useState(null); // { type, payload }
  const [ckSearch, setCkSearch] = useState('');
  const open = (type, payload) => setModal({ type, payload });
  const close = () => setModal(null);

  const s = scoped.startups.find((x) => x.id === id);

  const d = useMemo(() => {
    if (!s) return null;
    const cks = scoped.checkpoints.filter((c) => c.startupId === s.id).sort((a, b) => (a.data < b.data ? 1 : -1));
    const irls = irlsDaStartup(scoped.irls, s.id);
    const okrs = scoped.okrs.filter((o) => o.startupId === s.id).sort((a, b) => a.numero - b.numero);
    const semestre = semestreDe(todayISO());
    const okrsSem = okrs.filter((o) => o.semestre === semestre);
    const docs = scoped.documents.filter((x) => x.startupId === s.id && !x.arquivado).sort((a, b) => (a.atualizadoEm < b.atualizadoEm ? 1 : -1));
    const ocorr = scoped.ocorrencias.filter((o) => o.startupId === s.id).sort((a, b) => (a.data < b.data ? 1 : -1));
    const mentorias = scoped.mentorias.filter((m) => m.startupId === s.id).sort((a, b) => (a.data < b.data ? 1 : -1));
    const concluidos = cks.filter((c) => c.status === 'concluido');
    const faltas = alertaFaltas(scoped.checkpoints, s.id);
    const atual = irls[irls.length - 1];
    const anterior = irls[irls.length - 2];

    // Linha do tempo do resumo: últimos acontecimentos relevantes
    const eventos = [
      ...concluidos.map((c) => ({ data: c.data, icon: Calendar, titulo: 'Checkpoint concluído', sub: c.ata?.ataUrl ? 'Ata vinculada ao Google Drive' : 'Ata registrada no sistema' })),
      ...irls.map((i, idx) => {
        const delta = idx > 0 ? notaIrl(i) - notaIrl(irls[idx - 1]) : null;
        return { data: i.data, icon: Target, titulo: `IRL atualizado para ${notaIrl(i)}`, sub: delta !== null ? `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} em relação ao semestre anterior` : `Primeiro diagnóstico (${i.semestre})` };
      }),
      ...cks.filter((c) => c.status === 'falta').map((c) => ({ data: c.data, icon: TriangleAlert, tone: 'danger', titulo: 'Falta registrada', sub: c.ata?.justificativa ? 'Justificativa registrada' : 'Sem justificativa' })),
    ].sort((a, b) => (a.data < b.data ? 1 : -1)).slice(0, 3);

    const frequencia = frequenciaWorkshops(scoped.workshops, s);
    const mentoriaMes = mentorias.some((m) => mesmoMes(m.data) && m.status !== 'cancelada');
    return {
      cks, irls, okrs, okrsSem, docs, ocorr, mentorias, eventos, faltas, atual, anterior,
      progresso: [
        { label: 'Checkpoints no ciclo', value: Math.min(100, (concluidos.length / mesesDecorridos(ciclo)) * 100), hint: `${concluidos.length} de ${mesesDecorridos(ciclo)} meses` },
        { label: 'OKRs concluídos', value: progressoOkrs(okrsSem), hint: okrsSem.length ? `${okrsSem.length} objetivos em ${semestre}` : 'Sem OKRs no semestre' },
        { label: 'Frequência workshops', value: frequencia, hint: frequencia === null ? 'Nenhum workshop realizado ainda' : '' },
        { label: 'Mentorias no mês', value: mentoriaMes ? 100 : 0, hint: mentoriaMes ? 'Cota do mês utilizada' : 'Cota do mês disponível' },
      ],
      status: statusStartup(s, { checkpoints: scoped.checkpoints, ocorrencias: scoped.ocorrencias, ciclo }),
    };
  }, [s, scoped, ciclo]);

  if (!s) {
    const existe = db.startups.some((x) => x.id === id);
    return (
      <EmptyState
        title={existe ? 'Startup fora do seu acesso ou de outro ciclo' : 'Startup não encontrada'}
        action={<Link to="/startups">← Voltar para startups</Link>}
      >
        {existe ? 'Ela pertence a uma trilha que não está no seu perfil, ou a um ciclo diferente do selecionado.' : null}
      </EmptyState>
    );
  }

  const founders = scoped.founders.filter((f) => f.startupId === s.id);
  const contrato = d.docs.find((x) => x.tipo === 'contrato');
  const contratoUrl = contrato?.url || s.contratoUrl;
  const ckFiltrados = d.cks.filter((c) => {
    const t = ckSearch.trim().toLowerCase();
    if (!t) return true;
    return [c.pauta, c.ata?.decisoes, c.ata?.encaminhamentos, c.ata?.pendencias].some((x) => (x || '').toLowerCase().includes(t));
  });
  const st = STATUS_STARTUP[d.status];

  const tabs = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'founders', label: 'Founders', count: founders.length },
    { id: 'checkpoints', label: 'Checkpoints' },
    { id: 'irl', label: 'IRL' },
    { id: 'okrs', label: 'OKRs' },
    { id: 'documentos', label: 'Documentos' },
    { id: 'historico', label: 'Histórico' },
  ];

  return (
    <>
      <div className="profile-top">
        <Link to="/startups" className="back-link"><ArrowLeft size={14} /> Voltar para startups</Link>
        <div className="page-actions">
          <Button variant="secondary" icon={Pencil} onClick={() => open('edit')}>Editar</Button>
          <Button variant="danger" icon={TriangleAlert} onClick={() => open('warning')}>Gerar advertência</Button>
          <Button onClick={() => open('checkpoint')} disabled={s.descontinuada}>+ Agendar checkpoint</Button>
        </div>
      </div>

      <Panel flush className="profile-card">
        <div className="profile-head">
          <Avatar name={s.nome} src={s.logo} size={75} square />
          <div className="profile-id">
            <h1>{s.nome}</h1>
            <div className="row-wrap">
              <Badge>{trilhaLabel(s.trilha)}</Badge>
              <Badge>{residenciaLabel(s.residencia)}</Badge>
              {d.faltas.total > 0 && <Badge tone="warning">{d.faltas.total} {d.faltas.total === 1 ? 'falta' : 'faltas'}</Badge>}
              {d.status !== 'regular' && <Badge tone={st.tone}>{st.label}</Badge>}
            </div>
            {s.descricao && <p className="muted">{s.descricao}</p>}
          </div>
          <div className="profile-irl">
            <span>IRL atual</span>
            <strong>{d.atual ? notaIrl(d.atual).toFixed(1) : '—'}</strong>
          </div>
        </div>

        <Tabs tabs={tabs} active={tab} onChange={setTab} />

        <div className="profile-body">
          {tab === 'resumo' && (
            <>
              <div className="info-grid">
                <InfoCard label="Segmento" value={s.segmento} />
                <InfoCard label="Ciclo" value={db.ciclos.find((c) => c.id === s.cicloId)?.nome} />
                <InfoCard label="Data de entrada" value={formatDate(s.dataEntrada)} />
                <InfoCard label="Responsável" value={s.responsavelId ? userName(s.responsavelId) : '—'} />
              </div>

              {d.eventos.length > 0 && (
                <div className="h-timeline" style={{ '--eventos': d.eventos.length }}>
                  {d.eventos.map((e, i) => (
                    <div key={i} className="h-timeline-item">
                      <IconCircle icon={e.icon} tone={e.tone} size={66} />
                      <strong>{e.titulo}</strong>
                      <span>{formatDate(e.data).slice(0, 5)} | {e.sub}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="progress-list">
                {d.progresso.map((p) => (
                  <div key={p.label} className="progress-row">
                    <span>{p.label}</span>
                    <ProgressBar value={p.value ?? 0} size="lg" label={p.label} />
                    <strong>{p.value === null || p.value === undefined ? '—' : `${Math.round(p.value)}%`}</strong>
                    {p.hint && <small>{p.hint}</small>}
                  </div>
                ))}
              </div>

              <div className="grid-2 resumo-extra">
                <section className="sub-panel">
                  <header>
                    <div>
                      <h3>Diagnóstico IRL atual</h3>
                      <p className="muted small">{d.atual ? `Semestre ${d.atual.semestre} · aplicado em ${formatDate(d.atual.data)}` : 'Ainda sem diagnóstico'}</p>
                    </div>
                    {d.atual?.documentoUrl && <Button variant="secondary" size="sm" icon={ExternalLink} href={d.atual.documentoUrl}>Documento do IRL</Button>}
                  </header>
                  {d.atual ? <IrlRadar irl={d.atual} anterior={d.anterior} height={280} /> : (
                    <EmptyState title="Sem IRL aplicado" action={<Button size="sm" onClick={() => open('irl')}>Aplicar IRL</Button>} />
                  )}
                </section>
                <section className="sub-panel">
                  <header><h3>Contrato e pasta</h3></header>
                  <div className="stack">
                    <a className={`doc-link ${contratoUrl ? '' : 'is-empty'}`} href={contratoUrl || undefined} target="_blank" rel="noopener noreferrer" onClick={(e) => !contratoUrl && (e.preventDefault(), setTab('documentos'))}>
                      <FileText size={22} />
                      <span><strong>Contrato assinado</strong><small>{contratoUrl ? 'Abrir no Google Drive' : 'Nenhum contrato vinculado — clique para vincular'}</small></span>
                    </a>
                    <a className={`doc-link ${s.driveFolderUrl ? '' : 'is-empty'}`} href={s.driveFolderUrl || undefined} target="_blank" rel="noopener noreferrer" onClick={(e) => !s.driveFolderUrl && (e.preventDefault(), open('edit'))}>
                      <FolderOpen size={22} />
                      <span><strong>Pasta da startup no Drive</strong><small>{s.driveFolderUrl ? 'Atas, diagnósticos e entregas' : 'Pasta não vinculada — clique para editar'}</small></span>
                    </a>
                    <div className="founder-mini">
                      {founders.map((f) => <Avatar key={f.id} name={f.nome} src={f.foto} size={36} />)}
                      <button className="link-btn" onClick={() => setTab('founders')}>{founders.length} {founders.length === 1 ? 'founder' : 'founders'} →</button>
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}

          {tab === 'founders' && (
            <>
              <div className="tab-toolbar">
                <p className="muted">Pessoas fundadoras e contatos da {s.nome}.</p>
                <Button icon={UserPlus} onClick={() => open('founder')}>Adicionar founder</Button>
              </div>
              {founders.length === 0 && <EmptyState title="Nenhum founder cadastrado" />}
              <div className="founder-grid">
                {founders.map((f) => (
                  <article key={f.id} className="founder-card">
                    <Avatar name={f.nome} src={f.foto} size={84} />
                    <div className="founder-info">
                      <strong>{f.nome}</strong>
                      <Badge size="sm">{f.cargo || 'Founder'}</Badge>
                      <ul>
                        <li><Mail size={15} />{f.email ? <a href={`mailto:${f.email}`}>{f.email}</a> : <span className="muted">Sem e-mail</span>}</li>
                        <li><Phone size={15} />{f.telefone ? <a href={`tel:+55${f.telefone}`}>{formatPhone(f.telefone)}</a> : <span className="muted">Sem celular</span>}</li>
                      </ul>
                    </div>
                    <div className="founder-actions">
                      {f.telefone && <Button variant="secondary" size="sm" icon={MessageCircle} href={whatsappLink(f.telefone)}>WhatsApp</Button>}
                      <Button variant="ghost" size="sm" icon={Pencil} onClick={() => open('founder', f)}>Editar</Button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {tab === 'checkpoints' && (
            <>
              <div className="tab-toolbar">
                <Input icon={Search} placeholder="Buscar nas atas (pauta, decisões, encaminhamentos)" value={ckSearch} onChange={(e) => setCkSearch(e.target.value)} className="grow" />
                <Button onClick={() => open('checkpoint')} disabled={s.descontinuada}>+ Agendar checkpoint</Button>
              </div>
              {ckFiltrados.length === 0 && <EmptyState title="Nenhum checkpoint encontrado" />}
              <div className="ck-history">
                {ckFiltrados.map((c) => (
                  <article key={c.id} className="ck-item">
                    <DateTile date={c.data} hora={c.hora} />
                    <div className="ck-item-body">
                      <div className="row-wrap">
                        <Badge tone={CK_STATUS[c.status].tone} size="sm">{CK_STATUS[c.status].label}</Badge>
                        <span className="muted small">{userName(c.responsavelId)} | {c.formato}</span>
                      </div>
                      {c.status === 'concluido' && c.ata && (
                        <dl className="ata-summary">
                          {c.ata.decisoes && <><dt>Decisões</dt><dd>{c.ata.decisoes}</dd></>}
                          {c.ata.encaminhamentos && <><dt>Encaminhamentos</dt><dd>{c.ata.encaminhamentos}</dd></>}
                          {c.ata.pendencias && <><dt>Pendências</dt><dd>{c.ata.pendencias}</dd></>}
                        </dl>
                      )}
                      {c.status === 'falta' && <p className="small muted">{c.ata?.justificativa ? `Justificativa: ${c.ata.justificativa}` : 'Falta sem justificativa.'}</p>}
                      {c.status === 'agendado' && <p className="small muted">Pauta: {c.pauta}</p>}
                    </div>
                    <div className="ck-item-actions">
                      {c.ata?.ataUrl && <Button variant="ghost" size="sm" icon={ExternalLink} href={c.ata.ataUrl}>Ata no Drive</Button>}
                      <Button variant="secondary" size="sm" onClick={() => open('ata', c)}>{c.status === 'agendado' ? 'Registrar ata' : 'Abrir'}</Button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {tab === 'irl' && (
            <>
              <div className="tab-toolbar">
                <p className="muted">Diagnósticos semestrais de maturidade (Innovation Readiness Level).</p>
                <Button onClick={() => open('irl')}>+ Aplicar IRL</Button>
              </div>
              {!d.atual ? <EmptyState title="Nenhum diagnóstico IRL registrado" /> : (
                <div className="grid-2">
                  <section className="sub-panel">
                    <header><h3>Diagnóstico {d.atual.semestre}</h3><strong className="irl-total">{notaIrl(d.atual)}</strong></header>
                    <IrlRadar irl={d.atual} anterior={d.anterior} />
                  </section>
                  <section className="sub-panel">
                    <header><h3>Evolução histórica</h3></header>
                    <IrlEvolution irls={d.irls} />
                  </section>
                  <section className="sub-panel span-2">
                    <div className="table-wrap">
                      <table className="table">
                        <thead><tr><th>Semestre</th>{IRL_EIXOS.map((e) => <th key={e.id}>{e.label}</th>)}<th>Geral</th><th>Documento</th><th /></tr></thead>
                        <tbody>
                          {[...d.irls].reverse().map((i) => (
                            <tr key={i.id}>
                              <td>{i.semestre} <span className="muted small">({i.origem === 'planilha' ? 'planilha' : 'manual'})</span></td>
                              {IRL_EIXOS.map((e) => <td key={e.id}>{Number(i.scores[e.id]).toFixed(1)}</td>)}
                              <td className="strong">{notaIrl(i)}</td>
                              <td>{i.documentoUrl ? <a href={i.documentoUrl} target="_blank" rel="noopener noreferrer">Abrir</a> : '—'}</td>
                              <td><Button variant="ghost" size="sm" onClick={() => open('irl', i)}>Editar</Button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}
            </>
          )}

          {tab === 'okrs' && (
            <>
              <div className="tab-toolbar">
                <p className="muted">Objetivos e resultados-chave da startup.</p>
                <Button icon={Plus} onClick={() => open('okr')}>Novo objetivo</Button>
              </div>
              <OkrList okrs={d.okrs} startupId={s.id} />
            </>
          )}

          {tab === 'documentos' && (
            <>
              <div className="tab-toolbar">
                <div className="row-wrap">
                  {s.driveFolderUrl && <Button variant="secondary" icon={FolderOpen} href={s.driveFolderUrl}>Abrir pasta no Drive</Button>}
                </div>
                <Button onClick={() => open('doc')}>+ Vincular documento</Button>
              </div>
              <div className={`contract-card ${contratoUrl ? '' : 'is-missing'}`}>
                <FileText size={28} />
                <div>
                  <strong>Contrato assinado</strong>
                  <span>{contratoUrl ? (contrato ? `${contrato.nome} · atualizado em ${formatDateTime(contrato.atualizadoEm)}` : 'Link salvo no cadastro da startup') : 'Nenhum contrato assinado vinculado ainda.'}</span>
                </div>
                {contratoUrl
                  ? <Button variant="secondary" icon={ExternalLink} href={contratoUrl}>Abrir no Drive</Button>
                  : <Button onClick={() => open('doc', { tipo: 'contrato' })}>Vincular contrato</Button>}
              </div>
              {d.docs.length === 0 ? <EmptyState title="Nenhum documento vinculado" /> : (
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Documento</th><th>Tipo</th><th>Atualizado</th><th>Responsável</th><th /></tr></thead>
                    <tbody>
                      {d.docs.map((x) => (
                        <tr key={x.id}>
                          <td className="strong">{x.nome}</td>
                          <td><Badge size="sm">{tipoDocLabel(x.tipo)}</Badge></td>
                          <td>{formatDateTime(x.atualizadoEm)}</td>
                          <td>{userName(x.responsavelId)}</td>
                          <td><Button variant="secondary" size="sm" icon={ExternalLink} href={x.url}>Abrir no Drive</Button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {tab === 'historico' && (
            <>
              <div className="tab-toolbar">
                <p className="muted">Advertências, migrações, faltas e mudanças de residência.</p>
                <div className="row-wrap">
                  <Button variant="secondary" icon={ArrowRightLeft} onClick={() => open('migracao')} disabled={s.descontinuada}>Migrar trilha</Button>
                  <Button variant="secondary" onClick={() => open('residencia')} disabled={s.descontinuada}>Alterar residência</Button>
                  <Button variant="danger" icon={Ban} onClick={() => open('descontinuacao')} disabled={s.descontinuada}>Descontinuar</Button>
                </div>
              </div>
              {d.ocorr.length === 0 && <EmptyState title="Sem ocorrências registradas" />}
              <ul className="history-list">
                {d.ocorr.map((o) => (
                  <li key={o.id}>
                    <Badge tone={o.tipo === 'advertencia' || o.tipo === 'descontinuacao' || o.tipo === 'falta' ? 'danger' : 'blue'} size="sm">
                      {{ advertencia: 'Advertência', migracao: 'Migração', residencia: 'Residência', falta: 'Falta', descontinuacao: 'Descontinuação' }[o.tipo]}
                    </Badge>
                    <div>
                      <strong>
                        {o.tipo === 'migracao' && `${trilhaLabel(o.de)} → ${trilhaLabel(o.para)}`}
                        {o.tipo === 'residencia' && `${residenciaLabel(o.de)} → ${residenciaLabel(o.para)}`}
                        {o.tipo === 'advertencia' && o.motivo}
                        {o.tipo === 'falta' && 'Falta em checkpoint'}
                        {o.tipo === 'descontinuacao' && 'Startup descontinuada do programa'}
                      </strong>
                      <span>{o.tipo === 'advertencia' ? o.justificativa : o.motivo}</span>
                    </div>
                    <small>{formatDateTime(o.data)} · {userName(o.autorId)}</small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </Panel>

      {modal?.type === 'edit' && <ModalStartup startup={s} onClose={close} />}
      {modal?.type === 'warning' && <ModalAdvertencia startupId={s.id} onClose={close} />}
      {modal?.type === 'checkpoint' && <ModalCheckpoint startupId={s.id} onClose={close} />}
      {modal?.type === 'reschedule' && <ModalCheckpoint startupId={s.id} defaultDate={modal.payload} onClose={close} />}
      {modal?.type === 'edit-schedule' && <ModalCheckpoint checkpoint={modal.payload} onClose={close} />}
      {modal?.type === 'ata' && (
        <ModalAta checkpoint={modal.payload} onClose={close} onReschedule={() => open('reschedule')}
          onEditSchedule={() => open('edit-schedule', modal.payload)} />
      )}
      {modal?.type === 'founder' && <ModalFundador startupId={s.id} founder={modal.payload} onClose={close} />}
      {modal?.type === 'irl' && <ModalIrl startupId={s.id} irl={modal.payload} onClose={close} />}
      {modal?.type === 'okr' && <ModalOkr startupId={s.id} onClose={close} />}
      {modal?.type === 'doc' && <ModalDocumento startupId={s.id} tipo={modal.payload?.tipo} onClose={close} />}
      {['migracao', 'residencia', 'descontinuacao'].includes(modal?.type) && <ModalMudancaStartup startup={s} tipo={modal.type} onClose={close} />}
    </>
  );
}
