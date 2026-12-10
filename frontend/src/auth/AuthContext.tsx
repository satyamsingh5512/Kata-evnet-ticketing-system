import { useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, onUnauthorized } from '../api/client';
import { clearSession, loadSession, saveSession, type Session } from '../api/session';
import type { User } from '../api/types';

interface Credentials {
  email: string;
  password: string;
}

interface AuthState {
  user: User | null;
  isAdmin: boolean;
  // A message to show on the login page, e.g. why the user was logged out.
  notice: string | null;
  login: (credentials: Credentials) => Promise<void>;
  register: (details: Credentials & { name: string }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(() => loadSession()?.user ?? null);
  const [notice, setNotice] = useState<string | null>(null);

  const endSession = useCallback(
    (reason: string | null) => {
      clearSession();
      queryClient.clear();
      setUser(null);
      setNotice(reason);
    },
    [queryClient],
  );

  useEffect(() => onUnauthorized((message) => endSession(message)), [endSession]);

  const login = useCallback(async (credentials: Credentials) => {
    const session = await apiRequest<Session>('/api/auth/login', { method: 'POST', body: credentials });
    saveSession(session);
    setNotice(null);
    setUser(session.user);
  }, []);

  const register = useCallback(
    async (details: Credentials & { name: string }) => {
      await apiRequest<User>('/api/auth/register', { method: 'POST', body: details });
      await login({ email: details.email, password: details.password });
    },
    [login],
  );

  const value = useMemo<AuthState>(
    () => ({
      user,
      isAdmin: user?.role === 'ADMIN',
      notice,
      login,
      register,
      logout: () => endSession(null),
    }),
    [user, notice, login, register, endSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}
