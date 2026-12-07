import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { DATA_SOURCE, DEMO_MODE } from '../../config/env';

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [telaPequena, setTelaPequena] = useState(() => window.matchMedia('(max-width: 1100px)').matches);
  const [barraRecolhida, setBarraRecolhida] = useState(() => {
    try { return localStorage.getItem('unifor-hub:barra-recolhida') === 'true'; } catch { return false; }
  });
  const menuVisivel = telaPequena ? menuOpen : !barraRecolhida;

  useEffect(() => {
    const media = window.matchMedia('(max-width: 1100px)');
    const atualizarTela = (event) => {
      setTelaPequena(event.matches);
      setMenuOpen(false);
    };
    media.addEventListener('change', atualizarTela);
    return () => media.removeEventListener('change', atualizarTela);
  }, []);

  useEffect(() => {
    if (!telaPequena || !menuOpen) return;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const fecharComEscape = (event) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      requestAnimationFrame(() => document.getElementById('alternar-menu')?.focus());
    };
    const sidebar = document.getElementById('menu-lateral');
    sidebar?.querySelector('button, a')?.focus();
    window.addEventListener('keydown', fecharComEscape);
    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', fecharComEscape);
    };
  }, [telaPequena, menuOpen]);

  const alternarMenu = () => {
    if (telaPequena) {
      setMenuOpen((open) => !open);
      return;
    }
    const recolhida = !barraRecolhida;
    setBarraRecolhida(recolhida);
    try { localStorage.setItem('unifor-hub:barra-recolhida', String(recolhida)); } catch { /* Preferência apenas nesta sessão. */ }
  };

  const fecharMenu = () => {
    setMenuOpen(false);
    requestAnimationFrame(() => document.getElementById('alternar-menu')?.focus());
  };

  return (
    <div className={`app-shell ${barraRecolhida ? 'sidebar-collapsed' : ''}`}>
      <Sidebar open={menuOpen} visible={menuVisivel} onNavigate={() => setMenuOpen(false)} onClose={fecharMenu} />
      {telaPequena && menuOpen && <div className="sidebar-scrim" onClick={fecharMenu} aria-hidden="true" />}
      <div className="app-main" inert={telaPequena && menuOpen ? '' : undefined}>
        <Topbar onMenu={alternarMenu} menuVisible={menuVisivel} mobile={telaPequena} />
        {DEMO_MODE && DATA_SOURCE === 'local' && (
          <div className="demo-banner">
            Modo demonstração: dados fictícios salvos apenas neste navegador. Firebase, API e integrações Google ainda não configurados.
          </div>
        )}
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
