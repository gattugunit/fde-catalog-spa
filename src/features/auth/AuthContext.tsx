"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useCallback,
  type ReactNode,
} from "react";
import { apiClient, setAuthToken } from "../../api/client";
import { useIsHydrated, useLocalStorage } from "../../hooks/useLocalStorage";

export interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthSession {
  token: string;
  user: User;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  /** false until the saved session has been read on the client */
  isHydrated: boolean;
  login: (email: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useLocalStorage<AuthSession | null>(
    "fde_auth_session",
    null,
  );
  const isHydrated = useIsHydrated();

  // Sync token into Axios memory whenever session changes
  setAuthToken(session?.token ?? null);

  const login = useCallback(
    async (email: string) => {
      const response = await apiClient.post<AuthSession>("/auth/login", {
        email,
      });
      setAuthToken(response.data.token);
      setSession(response.data);
    },
    [setSession],
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setSession(null);
  }, [setSession]);

  // Listen for global 401 events emitted by our Axios response interceptor
  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () =>
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, [logout]);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.token),
      isHydrated,
      login,
      logout,
    }),
    [session, isHydrated, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
