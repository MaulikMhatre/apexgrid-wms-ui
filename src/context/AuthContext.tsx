import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { User, UserRole } from "../types/wms";
import {
  apiFetch,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  isTokenExpiringSoon,
  refreshAccessToken,
  registerSessionExpiredHandler,
  setTokens,
} from "../lib/api";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  sessionExpired: boolean;
  clearSessionExpired: () => void;
  login: (username: string, password: string) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      setUser(null);
      setSessionExpired(true);
    });
  }, []);

  const refreshUser = useCallback(async () => {
    let token = getAccessToken();
    if (!token && getRefreshToken()) {
      token = await refreshAccessToken();
    } else if (token && isTokenExpiringSoon(token) && getRefreshToken()) {
      token = await refreshAccessToken();
    }

    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const me = await apiFetch<User>("/api/v1/auth/me/");
      setUser(me);
      setSessionExpired(false);
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (username: string, password: string): Promise<User> => {
    const data = await apiFetch<{ access: string; refresh: string; user: User }>(
      "/api/v1/auth/login/",
      {
        method: "POST",
        body: JSON.stringify({ username, password }),
      },
      false
    );
    setTokens(data.access, data.refresh);
    setUser(data.user);
    setSessionExpired(false);
    return data.user;
  };

  const logout = () => {
    const refresh = getRefreshToken();
    if (refresh) {
      apiFetch("/api/v1/auth/logout/", {
        method: "POST",
        body: JSON.stringify({ refresh }),
      }, false).catch(() => {});
    }
    clearTokens();
    setUser(null);
    setSessionExpired(false);
  };

  const clearSessionExpired = () => setSessionExpired(false);

  const hasRole = (...roles: UserRole[]) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionExpired,
        clearSessionExpired,
        login,
        logout,
        refreshUser,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
