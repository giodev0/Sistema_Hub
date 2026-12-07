// Leitura centralizada das variáveis de ambiente.
import 'dotenv/config';

const env = process.env;
const bool = (value, fallback) => (value === undefined || value === '' ? fallback : value === 'true');

export const IS_PRODUCTION = env.NODE_ENV === 'production' || Boolean(env.VERCEL);

export const config = {
  port: Number(env.PORT || 3333),
  corsOrigins: (env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim()).filter(Boolean),
  firebaseProjectId: env.FIREBASE_PROJECT_ID || 'unifor-hub',
  driveServiceAccount: env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON,
  calendarId: env.GOOGLE_CALENDAR_ID?.trim(),
  calendarServiceAccount: env.GOOGLE_CALENDAR_SERVICE_ACCOUNT_JSON || env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON,
  symplaToken: env.SYMPLA_API_TOKEN?.trim(),
  allowedEmailDomains: (env.ALLOWED_EMAIL_DOMAINS || ['edu.unifor.br', 'unifor.br', env.ALLOWED_EMAIL_DOMAIN].filter(Boolean).join(','))
    .split(',').map((domain) => domain.trim().toLowerCase()).filter(Boolean),
  requireEmailVerified: bool(env.REQUIRE_EMAIL_VERIFIED, true),
  // O atalho de desenvolvimento nunca fica ativo em produção, mesmo se a variável for esquecida como true.
  devBypass: bool(env.AUTH_DEV_BYPASS, false) && !IS_PRODUCTION,
  devUserEmail: env.AUTH_DEV_EMAIL || '',
  rateLimitPerMinute: Number(env.RATE_LIMIT_PER_MINUTE || 1500),
};
