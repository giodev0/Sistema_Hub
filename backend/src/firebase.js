// Verificação dos ID tokens do Firebase, como descrito na documentação do Firebase
// ("Verify ID tokens using a third-party JWT library"): assinatura RS256 com as chaves públicas
// do Google, emissor e audiência do projeto. Só precisa do ID do projeto — nenhuma chave privada.
// Usa a biblioteca jose em vez do firebase-admin, que não carrega no ambiente da Vercel.
import { createRemoteJWKSet, jwtVerify } from 'jose';

const GOOGLE_JWKS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

/** Erros de token levam código "auth/..." (viram 401); falhas de rede seguem sem código (viram 503). */
function authError(message) {
  return Object.assign(new Error(message), { code: 'auth/invalid-id-token' });
}

export function firebaseVerifier(projectId, { jwks = createRemoteJWKSet(new URL(GOOGLE_JWKS)) } = {}) {
  return async (token) => {
    let payload;
    try {
      ({ payload } = await jwtVerify(token, jwks, {
        algorithms: ['RS256'],
        issuer: `https://securetoken.google.com/${projectId}`,
        audience: projectId,
      }));
    } catch (e) {
      // Erros do jose sobre o token têm code ERR_JWT_* / ERR_JWS_* / ERR_JWKS_NO_MATCHING_KEY;
      // tempo esgotado ou falha ao baixar as chaves não são culpa do token.
      if (/^ERR_(JWT|JWS|JWKS_NO_MATCHING_KEY|JOSE_NOT_SUPPORTED)/.test(e.code || '')) throw authError(e.message);
      throw e;
    }
    if (typeof payload.sub !== 'string' || !payload.sub) throw authError('Token sem usuário (sub).');
    if (typeof payload.auth_time !== 'number' || payload.auth_time * 1000 > Date.now() + 60_000) {
      throw authError('Horário de autenticação inválido.');
    }
    return payload; // contém email e email_verified, como o firebase-admin devolvia
  };
}
