// Autenticação: valida o ID token do Firebase e carrega o perfil do usuário na tabela users.
import { HttpError } from '../errors.js';
import { isInstitutionalEmail } from '../institutionalEmail.js';
import { logger } from '../logger.js';

async function loadUser(pool, email) {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email.toLowerCase()]);
  const u = rows[0];
  if (!u) throw new HttpError(403, 'Este e-mail ainda não tem um perfil no Hub. Solicite o cadastro ao coordenador.');
  if (u.status !== 'ativo') throw new HttpError(403, 'Este usuário está inativo. Fale com o coordenador do Hub.');
  const trilhas = typeof u.trilhas === 'string' ? JSON.parse(u.trilhas) : u.trilhas;
  return { id: u.id, nome: u.nome, email: u.email, perfil: u.perfil, trilhas: Array.isArray(trilhas) ? trilhas : [] };
}

/**
 * verifyToken(token) devolve as claims do Firebase ({ email, email_verified }) ou lança um erro
 * com code "auth/...". Nos testes, uma função falsa substitui o Firebase.
 */
export function createAuth({ pool, config, verifyToken }) {
  if (config.devBypass) logger.warn('AUTH_DEV_BYPASS ativo: a API aceita X-Dev-User sem token. Use só no seu computador.');

  return async function requireAuth(req, _res, next) {
    try {
      let email;
      const token = (req.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
      if (config.devBypass && !token) {
        email = req.get('X-Dev-User') || config.devUserEmail;
      } else {
        if (!token) throw new HttpError(401, 'Sessão ausente ou expirada. Entre novamente.');
        let claims;
        try {
          claims = await verifyToken(token);
        } catch (e) {
          if (String(e.code || '').startsWith('auth/')) throw new HttpError(401, 'Sessão inválida ou expirada. Entre novamente.');
          logger.error('Falha ao validar token no Firebase', { requestId: req.id, error: e.message });
          throw new HttpError(503, 'Não foi possível validar o login agora. Tente novamente em instantes.');
        }
        if (!isInstitutionalEmail(claims.email, config.allowedEmailDomains)) {
          throw new HttpError(403, 'Use uma conta institucional da Unifor.');
        }
        if (config.requireEmailVerified && !claims.email_verified) {
          throw new HttpError(403, 'E-mail ainda não verificado. Entre com o Google institucional ou verifique o e-mail da conta.');
        }
        email = claims.email;
      }
      if (!email) throw new HttpError(401, 'Não autenticado.');
      req.user = await loadUser(pool, email); // erro de banco segue para o errorHandler (503), não vira 401
      next();
    } catch (e) {
      next(e);
    }
  };
}
