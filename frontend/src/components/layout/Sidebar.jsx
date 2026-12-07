import { NavLink } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import { NAV_SECTIONS } from './navigation';
import { useAuth } from '../../contexts/AuthContext';
import { perfilLabel, trilhaLabel } from '../../constants/domain';
import hubLogo from '../../assets/figma-login/hub-white.png';

export default function Sidebar({ open, visible, onNavigate, onClose }) {
  const { user, logout } = useAuth();
  const isCoord = user.perfil === 'coordenador';

  return (
    <aside id="menu-lateral" className={`sidebar ${open ? 'is-open' : ''}`} inert={visible ? undefined : ''}>
      <button type="button" className="sidebar-close" onClick={onClose} aria-label="Fechar menu"><X size={18} /></button>
      <a className="sidebar-brand" href="https://unifor.br/web/pesquisa-inovacao/hub" target="_blank" rel="noopener noreferrer" aria-label="Conheça o Unifor Hub">
        <span className="brand-logo"><img src={hubLogo} alt="" /></span>
        <span>
          <strong>UNIFOR HUB</strong>
          <small>Gestão de Startups</small>
        </span>
      </a>

      <nav className="sidebar-nav" aria-label="Navegação principal">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="nav-section">
            <p className="nav-section-title">{section.title}</p>
            {section.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} onClick={onNavigate} className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}>
                  <Icon size={21} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <p>
          <span className="muted-light">Perfil atual:</span> <strong>{perfilLabel(user.perfil)}</strong>
        </p>
        <p className="muted-light">
          {isCoord ? 'Visão consolidada de todas as trilhas.' : `Trilha: ${user.trilhas.map(trilhaLabel).join(', ')}.`}
        </p>
        <button className="logout-btn" onClick={logout} aria-label="Sair e voltar para o login" title="Sair">
          <LogOut size={20} />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
}
