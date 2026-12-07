import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, FileText, Menu, PanelLeftClose, PanelLeftOpen, Presentation, Rocket, Search, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { perfilLabel } from '../../constants/domain';
import Avatar from '../ui/Avatar';
import { indicadoresPainel } from '../../utils/metrics';

function useClickOutside(ref, onClose) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && onClose();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, onClose]);
}

function GlobalSearch() {
  const { scoped } = useData();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    const has = (s) => String(s || '').toLowerCase().includes(term);
    return [
      ...scoped.startups.filter((s) => has(s.nome) || has(s.cnpj) || has(s.segmento))
        .map((s) => ({ key: s.id, icon: Rocket, label: s.nome, meta: 'Startup', to: `/startups/${s.id}` })),
      ...scoped.mentors.filter((m) => has(m.nome) || has(m.area) || m.expertises.some(has))
        .map((m) => ({ key: m.id, icon: Presentation, label: m.nome, meta: `Mentor · ${m.area}`, to: `/mentorias/${m.id}` })),
      ...scoped.documents.filter((d) => has(d.nome))
        .map((d) => ({ key: d.id, icon: FileText, label: d.nome, meta: 'Documento', href: d.url })),
    ].slice(0, 8);
  }, [q, scoped]);

  const go = (r) => {
    setOpen(false);
    setQ('');
    if (r.to) navigate(r.to);
    else if (r.href) window.open(r.href, '_blank', 'noopener');
  };

  return (
    <div className="global-search" ref={ref}>
      <Search size={16} className="input-icon" aria-hidden="true" />
      <input
        className="input has-icon"
        placeholder="Buscar startup, mentor, documento..."
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => e.key === 'Enter' && results[0] && go(results[0])}
        aria-label="Buscar no sistema"
      />
      {open && q.trim().length >= 2 && (
        <div className="dropdown search-results">
          {results.length === 0 && <p className="dropdown-empty">Nenhum resultado para “{q}”.</p>}
          {results.map((r) => (
            <button key={r.key} className="dropdown-item" onClick={() => go(r)}>
              <r.icon size={16} />
              <span>{r.label}</span>
              <small>{r.meta}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const data = useData();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  const m = indicadoresPainel({ ...data.scoped, ciclo: data.ciclo });
  const items = [
    ...m.comFaltas.map((s) => ({ key: `f${s.id}`, text: `${s.nome} atingiu o limite de faltas`, to: `/startups/${s.id}` })),
    ...(m.irlPendentes.length ? [{ key: 'irl', text: `${m.irlPendentes.length} diagnósticos IRL pendentes (${m.semestre})`, to: '/irl-okrs' }] : []),
    ...(m.semMentoria.length ? [{ key: 'ment', text: `${m.semMentoria.length} startups sem mentoria no mês`, to: '/mentorias' }] : []),
  ];
  return (
    <div className="notif" ref={ref}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label={`Notificações (${items.length})`}>
        <Bell size={20} />
        {items.length > 0 && <span className="notif-dot" />}
      </button>
      {open && (
        <div className="dropdown notif-menu">
          <p className="dropdown-title">Atenções do ciclo</p>
          {items.length === 0 && <p className="dropdown-empty">Nada pendente por aqui.</p>}
          {items.map((i) => (
            <Link key={i.key} to={i.to} className="dropdown-item" onClick={() => setOpen(false)}>{i.text}</Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Topbar({ onMenu, menuVisible, mobile }) {
  const { user } = useAuth();
  const { db, cicloId, setCicloId } = useData();
  const MenuIcon = mobile ? (menuVisible ? X : Menu) : (menuVisible ? PanelLeftClose : PanelLeftOpen);
  const menuLabel = mobile
    ? (menuVisible ? 'Fechar menu' : 'Abrir menu')
    : (menuVisible ? 'Recolher barra lateral' : 'Expandir barra lateral');

  return (
    <header className="topbar">
      <button id="alternar-menu" type="button" className="icon-btn menu-btn" onClick={onMenu} aria-label={menuLabel} title={menuLabel} aria-expanded={menuVisible} aria-controls="menu-lateral"><MenuIcon size={20} strokeWidth={1.75} /></button>
      <div className="topbar-filters">
        <GlobalSearch />
        <div className="select-wrap cycle-select">
          <select className="input select" value={cicloId || ''} onChange={(e) => setCicloId(e.target.value)} aria-label="Ciclo">
            {db.ciclos.map((c) => <option key={c.id} value={c.id}>Ciclo {c.nome}</option>)}
          </select>
        </div>
      </div>
      <div className="topbar-right">
        <Notifications />
        <span className="topbar-divider" />
        <div className="topbar-user">
          <Avatar name={user.nome} size={40} />
          <div>
            <strong>{user.nome}</strong>
            <small>{perfilLabel(user.perfil)}</small>
          </div>
        </div>
      </div>
    </header>
  );
}
