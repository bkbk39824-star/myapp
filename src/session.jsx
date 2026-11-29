import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch } from './api.js';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadMeta = useCallback(async () => {
    try {
      const result = await apiFetch('/api/meta');
      setMeta(result);
      return result;
    } catch (err) {
      setError(err);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const result = await apiFetch('/api/auth/me');
        if (!active) return;
        setUser(result.user);
        if (result.user) await loadMeta();
      } catch (err) {
        if (active) setError(err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadMeta]);

  const login = useCallback(
    async (email, password) => {
      const result = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setUser(result.user);
      await loadMeta();
      return result.user;
    },
    [loadMeta],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      /* الجلسة تُنظَّف محلياً في كل الحالات */
    }
    setUser(null);
    setMeta(null);
  }, []);

  const value = useMemo(
    () => ({ user, meta, loading, error, login, logout, reloadMeta: loadMeta }),
    [user, meta, loading, error, login, logout, loadMeta],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}
