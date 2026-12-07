import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { COLLECTIONS, dataAdapter } from '../services/repositories';
import { selecionarCiclo, filtrarDadosVisiveis } from '../services/escopoDados';
import { useAuth } from './AuthContext';

const DataContext = createContext(null);
const CICLO_KEY = 'unifor-hub:ciclo';

// Mantém os dados carregados e compartilha as operações usadas pelas páginas.
export function DataProvider({ children }) {
  const { user } = useAuth();
  const [db, setDb] = useState(null);
  const [error, setError] = useState(null);
  const [cicloId, setCicloIdState] = useState(() => {
    try { return localStorage.getItem(CICLO_KEY); } catch { return null; }
  });

  const load = useCallback(async () => {
    try {
      const entries = await Promise.all(COLLECTIONS.map(async (collection) => [collection, await dataAdapter.list(collection)]));
      setDb(Object.fromEntries(entries));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const setCicloId = (id) => {
    setCicloIdState(id);
    try { localStorage.setItem(CICLO_KEY, id); } catch { /* ignore */ }
  };

  const create = useCallback(async (name, item) => {
    const record = await dataAdapter.create(name, item);
    setDb((current) => ({ ...current, [name]: [...current[name], record] }));
    return record;
  }, []);

  const update = useCallback(async (name, id, patch) => {
    const record = await dataAdapter.update(name, id, patch);
    setDb((current) => ({
      ...current,
      [name]: current[name].map((item) => item.id === id ? record : item),
    }));
    return record;
  }, []);

  const remove = useCallback(async (name, id) => {
    await dataAdapter.remove(name, id);
    setDb((current) => ({ ...current, [name]: current[name].filter((item) => item.id !== id) }));
  }, []);

  const log = useCallback(
    (acao, descricao) => create('audit', { data: new Date().toISOString(), usuarioId: user?.id, acao, descricao }),
    [create, user],
  );

  const resetDemo = useCallback(async () => {
    await dataAdapter.reset();
    await load();
  }, [load]);

  const value = useMemo(() => {
    if (!db) return null;
    const ciclo = selecionarCiclo(db.ciclos, cicloId);
    const { scoped, inScope } = filtrarDadosVisiveis(db, user, ciclo);

    const userName = (id) => db.users.find((u) => u.id === id)?.nome || '—';
    const startupName = (id) => db.startups.find((s) => s.id === id)?.nome || '—';

    return {
      db, scoped, ciclo, cicloId: ciclo?.id, setCicloId, inScope,
      settings: db.settings[0] || { id: 'geral' },
      create, update, remove, log, reload: load, resetDemo,
      userName, startupName,
    };
  }, [db, cicloId, user, create, update, remove, log, load, resetDemo]);

  if (error) {
    return (
      <div className="fullscreen-message">
        <h2>Não foi possível carregar os dados</h2>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={load}>Tentar novamente</button>
      </div>
    );
  }
  if (!value) return <div className="fullscreen-message"><div className="spinner" /><p>Carregando dados do Hub…</p></div>;
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);
