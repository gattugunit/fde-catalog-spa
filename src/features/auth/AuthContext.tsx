"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useCallback,
  type ReactNode,
} from "react";
import {
  apiClient,
  onAccessTokenRefreshed,
  setAuthToken,
} from "../../api/client";
import { useIsHydrated, useLocalStorage } from "../../hooks/useLocalStorage";

export interface User {
  id: string;
  name: string;
  email: string;
}

/** Saved in localStorage. The refresh token is NOT here: it's an httpOnly cookie. */
interface AuthSession {
  accessToken: string;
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
  setAuthToken(session?.accessToken ?? null);

  // The Axios interceptor refreshed an expired token: save the new one so a
  // reload doesn't start from the expired token again.
  useEffect(
    () =>
      onAccessTokenRefreshed((accessToken) =>
        setSession((prev) => (prev ? { ...prev, accessToken } : prev)),
      ),
    [setSession],
  );

  const login = useCallback(
    async (email: string) => {
      const { data } = await apiClient.post<AuthSession>("/auth/login", {
        email,
      });
      setAuthToken(data.accessToken);
      setSession({ accessToken: data.accessToken, user: data.user });
    },
    [setSession],
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setSession(null);
    // Only the server can clear the httpOnly refresh cookie. Fire and forget:
    // the user is signed out locally either way.
    apiClient.post("/auth/logout").catch(() => {});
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
      isAuthenticated: Boolean(session?.accessToken),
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
