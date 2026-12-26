import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { api, setOnUnauthorizedHandler } from '../services/api';
import { storage } from '../services/storage';

export type ProfileType =
  | 'estudante'
  | 'estagiario'
  | 'residente'
  | 'fisioterapeuta';

export interface User {
  id: string;
  name: string;
  email: string;
  profile_type: ProfileType;
  accepted_terms_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SignUpPayload {
  name: string;
  email: string;
  password: string;
  profile_type: ProfileType;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasAcceptedTerms: boolean;
  acceptTerms: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (payload: SignUpPayload) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);

  const signOut = useCallback(async () => {
    await storage.clearTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    setOnUnauthorizedHandler(() => {
      setUser(null);
    });
    return () => setOnUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        const [termsAccepted, accessToken] = await Promise.all([
          storage.getAcceptedTerms(),
          storage.getAccessToken(),
        ]);

        if (!mounted) return;
        setHasAcceptedTerms(termsAccepted);

        if (accessToken) {
          const { data } = await api.get<User>('/users/me');
          if (!mounted) return;
          setUser(data);
          if (data.accepted_terms_at && !termsAccepted) {
            await storage.setAcceptedTerms(true);
            if (mounted) setHasAcceptedTerms(true);
          }
        }
      } catch {
        await storage.clearTokens();
        if (mounted) setUser(null);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  const acceptTerms = useCallback(async () => {
    await storage.setAcceptedTerms(true);
    setHasAcceptedTerms(true);
    if (user) {
      try {
        const { data } = await api.put<User>('/users/me/accept-terms');
        setUser(data);
      } catch {
        // Aceite já garantido localmente; sincroniza em requisições futuras
      }
    }
  }, [user]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { data } = await api.post<TokenResponse>('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });
      await storage.setTokens(data.access_token, data.refresh_token);

      let loggedUser = data.user;
      if (hasAcceptedTerms && !loggedUser.accepted_terms_at) {
        try {
          const updated = await api.put<User>('/users/me/accept-terms');
          loggedUser = updated.data;
        } catch {
          // Segue com o usuário retornado no login
        }
      }
      setUser(loggedUser);
    },
    [hasAcceptedTerms]
  );

  const signUp = useCallback(
    async (payload: SignUpPayload) => {
      const { data } = await api.post<TokenResponse>('/auth/register', {
        ...payload,
        email: payload.email.trim().toLowerCase(),
        accept_terms: hasAcceptedTerms,
      });
      await storage.setTokens(data.access_token, data.refresh_token);
      setUser(data.user);
    },
    [hasAcceptedTerms]
  );

  const deleteAccount = useCallback(async () => {
    await api.delete('/users/me');
    await storage.clearTokens();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      hasAcceptedTerms,
      acceptTerms,
      signIn,
      signUp,
      signOut,
      deleteAccount,
    }),
    [
      user,
      isLoading,
      hasAcceptedTerms,
      acceptTerms,
      signIn,
      signUp,
      signOut,
      deleteAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
