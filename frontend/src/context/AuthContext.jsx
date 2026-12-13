import { createContext, useCallback, useContext, useState } from 'react';
import api, { clearAuthSession, getToken, setAuthSession } from '../services/api.js';
import LocalFixStorage from '../services/storage.js';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem('lf_user') || localStorage.getItem('lf_current_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser());
  const [token, setToken] = useState(() => getToken());

  const persistSession = useCallback((nextToken, nextUser) => {
    setAuthSession(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const updateUser = useCallback((partial) => {
    setUser((prev) => {
      if (!prev) return prev;
      const merged = { ...prev, ...partial };
      localStorage.setItem('lf_user', JSON.stringify(merged));
      localStorage.setItem('lf_current_user', JSON.stringify(merged));
      return merged;
    });
  }, []);

  const login = useCallback(
    async ({ email, password, expectedRole }) => {
      const data = await api.post('/auth/login', { email, password });
      const loggedUser = data.user;
      if (expectedRole && loggedUser.role !== expectedRole && loggedUser.role !== 'admin') {
        throw new Error(
          loggedUser.role === 'customer'
            ? "This email belongs to a Customer account. Please switch to 'Customer Account' above."
            : "This email belongs to a Service Worker account. Please switch to 'Service Worker' above."
        );
      }
      persistSession(data.token, loggedUser);
      return loggedUser;
    },
    [persistSession]
  );

  const registerCustomer = useCallback(
    async (payload) => {
      const data = await api.post('/auth/register/customer', payload);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const registerWorker = useCallback(
    async (payload) => {
      const data = await api.post('/auth/register/worker', payload);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    clearAuthSession();
    LocalFixStorage.logout();
    setToken(null);
    setUser(null);
  }, []);

  const isAuthenticated = Boolean(user && token && !token.startsWith('session-'));

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        login,
        registerCustomer,
        registerWorker,
        logout,
        updateUser,
        persistSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
