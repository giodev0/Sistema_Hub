// Verificação dos tokens do Firebase com chaves geradas no teste (sem rede).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { firebaseVerifier } from '../src/firebase.js';

const PROJECT = 'unifor-hub';
const { publicKey, privateKey } = await generateKeyPair('RS256');
const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256' };
const verify = firebaseVerifier(PROJECT, { jwks: createLocalJWKSet({ keys: [jwk] }) });

const now = Math.floor(Date.now() / 1000);
function token(claims = {}, { key = privateKey, kid = 'k1', iss = `https://securetoken.google.com/${PROJECT}`, aud = PROJECT, exp = now + 3600 } = {}) {
  return new SignJWT({ email: 'ana@edu.unifor.br', email_verified: true, auth_time: now - 10, ...claims })
    .setProtectedHeader({ alg: 'RS256', kid })
    .setIssuer(iss).setAudience(aud).setSubject('uid-1').setIssuedAt(now - 10).setExpirationTime(exp)
    .sign(key);
}

test('aceita token válido e devolve e-mail e verificação', async () => {
  const claims = await verify(await token());
  assert.equal(claims.email, 'ana@edu.unifor.br');
  assert.equal(claims.email_verified, true);
});

test('recusa token expirado, de outro projeto, de outro emissor ou com assinatura falsa', async () => {
  const outra = await generateKeyPair('RS256');
  const casos = [
    await token({}, { exp: now - 60 }),
    await token({}, { aud: 'outro-projeto' }),
    await token({}, { iss: 'https://securetoken.google.com/outro-projeto' }),
    await token({}, { key: outra.privateKey }),
    await token({}, { kid: 'desconhecida' }),
    'nao-e-um-token',
  ];
  for (const t of casos) {
    await assert.rejects(verify(t), (e) => e.code === 'auth/invalid-id-token');
  }
});

test('recusa auth_time no futuro', async () => {
  await assert.rejects(verify(await token({ auth_time: now + 3600 })), (e) => e.code === 'auth/invalid-id-token');
});

test('falha ao buscar as chaves não vira "token inválido" (vira 503 na API)', async () => {
  const offline = firebaseVerifier(PROJECT, { jwks: async () => { throw Object.assign(new Error('fetch failed'), { code: 'ECONNRESET' }); } });
  await assert.rejects(offline(await token()), (e) => !String(e.code).startsWith('auth/'));
});
