const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
export const MESES_LONGOS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

/** Converte 'AAAA-MM-DD' em Date local (evita deslocamento de fuso). */
export function parseDate(iso) {
  if (!iso) return null;
  if (iso instanceof Date) return iso;
  const [d] = String(iso).split('T');
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, (m || 1) - 1, day || 1);
}

export function toISODate(date) {
  const d = date instanceof Date ? date : new Date(date);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const todayISO = () => toISODate(new Date());

export function formatDate(iso) {
  const d = parseDate(iso);
  if (!d) return '—';
  return d.toLocaleDateString('pt-BR');
}

export function formatDateTime(isoDateTime) {
  if (!isoDateTime) return '—';
  const d = new Date(isoDateTime);
  return `${d.toLocaleDateString('pt-BR')} | ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

export function formatShortDateTime(isoDateTime) {
  const d = new Date(isoDateTime);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** "Hoje, 14:22" / "Ontem, 18:13" / "12/09/2026" */
export function formatRelative(isoDateTime) {
  if (!isoDateTime) return 'Nunca';
  const d = new Date(isoDateTime);
  const now = new Date();
  const hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const diff = Math.floor((new Date(now.toDateString()) - new Date(d.toDateString())) / 86400000);
  if (diff === 0) return `Hoje, ${hm}`;
  if (diff === 1) return `Ontem, ${hm}`;
  return d.toLocaleDateString('pt-BR');
}

export function dateTile(iso, hora) {
  const d = parseDate(iso);
  if (!d) return { day: '--', label: '' };
  return {
    day: String(d.getDate()).padStart(2, '0'),
    label: `${MESES[d.getMonth()]}${hora ? ` - ${hora}` : ''}`,
  };
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) {
    // "EcoMobi" -> "EM", "NexoPay" -> "NP"; sem maiúscula interna usa as duas primeiras letras
    const w = parts[0];
    const inner = w.slice(1).search(/[A-ZÀ-Ý]/);
    return (inner >= 0 ? w[0] + w[inner + 1] : w.slice(0, 2)).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Semestre letivo no formato do Hub: 2026.1 (jan–jun) / 2026.2 (jul–dez). */
export function semestreDe(iso) {
  const d = parseDate(iso) || new Date();
  return `${d.getFullYear()}.${d.getMonth() >= 6 ? 2 : 1}`;
}

export const pct = (n) => `${Math.round(n)}%`;

export function onlyDigits(s = '') {
  return String(s).replace(/\D/g, '');
}

export function formatCNPJ(v = '') {
  const d = onlyDigits(v).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export function formatCPF(v = '') {
  const d = onlyDigits(v).slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function formatPhone(v = '') {
  const d = onlyDigits(v).slice(0, 11);
  if (d.length <= 10) return d.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3').replace(/-$/, '');
  return d.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
}

/** Link do WhatsApp (wa.me) — assume DDI 55 quando o número tem 10/11 dígitos. */
export function whatsappLink(phone) {
  let d = onlyDigits(phone);
  if (!d) return null;
  if (d.length <= 11) d = `55${d}`;
  return `https://wa.me/${d}`;
}

export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function isValidUrl(s) {
  if (!s) return true;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}
