import {
  Activity, Calendar, FileText, LayoutDashboard, Presentation, RefreshCw, Rocket, Target, Users,
} from 'lucide-react';

/** Itens da barra lateral, na mesma ordem e agrupamento do Figma. */
export const NAV_SECTIONS = [
  {
    title: 'VISÃO GERAL',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/startups', label: 'Startups', icon: Rocket },
    ],
  },
  {
    title: 'ACOMPANHAMENTO',
    items: [
      { to: '/checkpoints', label: 'Checkpoints', icon: Calendar },
      { to: '/irl-okrs', label: 'IRL e OKRs', icon: Target },
      { to: '/mentorias', label: 'Mentorias', icon: Presentation },
      { to: '/workshops', label: 'Workshops', icon: Activity },
      { to: '/ciclos', label: 'Ciclos e Demo Day', icon: RefreshCw },
    ],
  },
  {
    title: 'GESTÃO',
    items: [
      { to: '/documentos', label: 'Documentos', icon: FileText },
      { to: '/usuarios', label: 'Usuários', icon: Users },
    ],
  },
];

/** Nome exibido no "breadcrumb" da barra superior. */
export function pageTitle(pathname) {
  if (pathname === '/') return 'Dashboard';
  if (/^\/startups\/.+/.test(pathname)) return 'Perfil da startup';
  if (/^\/mentorias\/.+/.test(pathname)) return 'Perfil do mentor';
  for (const s of NAV_SECTIONS) {
    const it = s.items.find((i) => i.to !== '/' && pathname.startsWith(i.to));
    if (it) return it.label;
  }
  return '';
}
