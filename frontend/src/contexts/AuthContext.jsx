import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_MODE } from '../config/env';
import { dataAdapter } from '../services/repositories';
import {
  onFirebaseUser, sendPasswordReset, signInWithEmail, signInWithGoogle, signOutFirebase,
} from '../services/firebase';

const AuthContext = createContext(null);
const SESSION_KEY = 'unifor-hub:session';

const store = {
  get() { try { return localStorage.getItem(SESSION_KEY); } catch { return null; } },
  set(v) { try { localStorage.setItem(SESSION_KEY, v); } catch { /* ignore */ } },
  clear() { try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ } },
};

/** O perfil (coordenador/analista/bolsista) e as trilhas vêm do cadastro de usuários do sistema. */
async function findProfile(email) {
  const users = await dataAdapter.list('users');
  const user = users.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (!user) throw new Error('Login confirmado pelo Firebase, mas este e-mail ainda não tem um perfil no Hub. Solicite o cadastro ao coordenador.');
  if (user.status !== 'ativo') throw new Error('Este usuário está inativo. Fale com o coordenador do Hub.');
  return user;
}

async function registerAccess(user, via) {
  const now = new Date().toISOString();
  await dataAdapter.update('users', user.id, { ultimoAcesso: now });
  await dataAdapter.create('audit', { data: now, usuarioId: user.id, acao: 'acesso', descricao: `Login via ${via}` });
  return { ...user, ultimoAcesso: now };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsub = () => {};
    (async () => {
      try {
        if (DEMO_MODE) {
          const id = store.get();
          if (id) {
            const users = await dataAdapter.list('users');
            const found = users.find((u) => u.id === id && u.status === 'ativo');
            if (found) setUser(found);
            else store.clear();
          }
          setLoading(false);
        } else {
          unsub = await onFirebaseUser(async (firebaseUser) => {
            if (!firebaseUser) {
              setUser(null);
              setLoading(false);
              return;
            }
            try {
              const profile = await findProfile(firebaseUser.email);
              setUser(profile);
            } catch {
              setUser(null);
              await signOutFirebase();
            }
            setLoading(false);
          });
        }
      } catch {
        setLoading(false);
      }
    })();
    return () => unsub();
  }, []);

  const loginWithEmail = useCallback(async (email, password) => {
    email = email.trim().toLowerCase();
    if (!email) throw new Error('Informe o e-mail.');
    if (DEMO_MODE) {
      const profile = await findProfile(email);
      const signedInUser = await registerAccess(profile, 'e-mail (modo demonstração)');
      store.set(signedInUser.id);
      setUser(signedInUser);
      return signedInUser;
    }
    if (!password) throw new Error('Informe a senha.');
    const firebaseUser = await signInWithEmail(email, password);
    const profile = await findProfile(firebaseUser.email);
    const signedInUser = await registerAccess(profile, 'e-mail e senha');
    setUser(signedInUser);
    return signedInUser;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    if (DEMO_MODE) throw new Error('O login com Google exige o Firebase configurado (veja o README).');
    const firebaseUser = await signInWithGoogle();
    const profile = await findProfile(firebaseUser.email);
    const signedInUser = await registerAccess(profile, 'Google institucional');
    setUser(signedInUser);
    return signedInUser;
  }, []);

  const resetPassword = useCallback(async (email) => {
    if (DEMO_MODE) throw new Error('A recuperação de senha é enviada pelo Firebase, que ainda não está configurado.');
    await sendPasswordReset(email);
  }, []);

  const logout = useCallback(async () => {
    store.clear();
    await signOutFirebase().catch(() => {});
    setUser(null);
  }, []);

  const refreshUser = useCallback((patch) => setUser((u) => (u ? { ...u, ...patch } : u)), []);

  const value = useMemo(
    () => ({ user, loading, loginWithEmail, loginWithGoogle, resetPassword, logout, refreshUser }),
    [user, loading, loginWithEmail, loginWithGoogle, resetPassword, logout, refreshUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
