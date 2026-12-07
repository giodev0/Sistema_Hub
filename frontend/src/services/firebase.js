// O modo sem Firebase usa os perfis locais de demonstração.
import { FIREBASE_CONFIG, FIREBASE_ENABLED, isInstitutionalEmail } from '../config/env';

let authPromise = null;

async function getAuthModule() {
  if (!FIREBASE_ENABLED) throw new Error('Firebase não configurado (preencha as variáveis VITE_FIREBASE_*).');
  if (!authPromise) {
    authPromise = (async () => {
      const { initializeApp } = await import('firebase/app');
      const authMod = await import('firebase/auth');
      const app = initializeApp(FIREBASE_CONFIG);
      return { auth: authMod.getAuth(app), mod: authMod };
    })();
  }
  return authPromise;
}

export async function signInWithEmail(email, password) {
  const { auth, mod } = await getAuthModule();
  const credential = await mod.signInWithEmailAndPassword(auth, email, password);
  return credential.user;
}

export async function signInWithGoogle() {
  const { auth, mod } = await getAuthModule();
  const provider = new mod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await mod.signInWithPopup(auth, provider);
  if (!isInstitutionalEmail(credential.user.email)) {
    await mod.signOut(auth);
    throw new Error('Use sua conta institucional da Unifor.');
  }
  return credential.user;
}

export async function sendPasswordReset(email) {
  const { auth, mod } = await getAuthModule();
  await mod.sendPasswordResetEmail(auth, email);
}

export async function signOutFirebase() {
  if (!FIREBASE_ENABLED) return;
  const { auth, mod } = await getAuthModule();
  await mod.signOut(auth);
}

export async function onFirebaseUser(callback) {
  const { auth, mod } = await getAuthModule();
  return mod.onAuthStateChanged(auth, callback);
}

export async function getIdToken() {
  if (!FIREBASE_ENABLED) return null;
  const { auth } = await getAuthModule();
  return auth.currentUser ? auth.currentUser.getIdToken() : null;
}
