import * as SecureStore from 'expo-secure-store';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/endpoints';
import { setAuthToken, setUnauthorizedHandler } from '../api/client';
import { queryClient } from '../lib/queryClient';
import type { AuthResponse, User } from '../api/types';

const TOKEN_KEY = 'accessToken';

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean; // true mientras se restaura la sesión guardada
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const clear = useCallback(async () => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    queryClient.clear(); // la caché es de la sesión: otra cuenta en el mismo celular no debe ver datos de la anterior
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
  }, []);

  const startSession = useCallback(async ({ accessToken, user: u }: AuthResponse) => {
    setAuthToken(accessToken);
    await SecureStore.setItemAsync(TOKEN_KEY, accessToken); // el JWT va en el almacenamiento seguro del SO
    setToken(accessToken);
    setUser(u);
  }, []);

  // Al abrir la app: restaurar la sesión y validarla con /auth/me.
  useEffect(() => {
    setUnauthorizedHandler(() => void clear());
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync(TOKEN_KEY);
        if (saved) {
          setAuthToken(saved);
          setUser(await authApi.me());
          setToken(saved);
        }
      } catch {
        await clear(); // token vencido o API caída: se pide login de nuevo
      } finally {
        setLoading(false);
      }
    })();
  }, [clear]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      token,
      loading,
      signIn: async (email, password) => startSession(await authApi.login(email, password)),
      signUp: async (email, password, name) => startSession(await authApi.register(email, password, name)),
      signOut: async () => {
        await authApi.logout().catch(() => undefined); // JWT sin estado: lo importante es descartarlo acá
        await clear();
      },
    }),
    [user, token, loading, startSession, clear],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth fuera de AuthProvider');
  return ctx;
}
