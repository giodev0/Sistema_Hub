// Leitura centralizada das variáveis de ambiente (Vite expõe apenas as prefixadas com VITE_).
const env = import.meta.env;

export const DATA_SOURCE = env.VITE_DATA_SOURCE === 'http' ? 'http' : 'local';
export const API_URL = (env.VITE_API_URL || '').replace(/\/$/, '');
export const GOOGLE_CALENDAR_SYNC = DATA_SOURCE === 'http' && env.VITE_GOOGLE_CALENDAR_SYNC === 'true';
export const SYMPLA_IMPORT = DATA_SOURCE === 'http' && env.VITE_SYMPLA_IMPORT === 'true';

export const FIREBASE_CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

export const FIREBASE_ENABLED = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.authDomain);
const allowedEmailDomains = (env.VITE_ALLOWED_EMAIL_DOMAINS || ['edu.unifor.br', 'unifor.br', env.VITE_ALLOWED_EMAIL_DOMAIN].filter(Boolean).join(','))
  .split(',').map((domain) => domain.trim().toLowerCase()).filter(Boolean);

export function isInstitutionalEmail(email) {
  if (typeof email !== 'string') return false;
  const parts = email.trim().toLowerCase().split('@');
  return parts.length === 2 && Boolean(parts[0]) && allowedEmailDomains.includes(parts[1]);
}

/** Modo demonstração: sem Firebase, o login aceita os e-mails cadastrados e os dados ficam no navegador. */
export const DEMO_MODE = !FIREBASE_ENABLED;
