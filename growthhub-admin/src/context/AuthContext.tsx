import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { api } from "../api/client";

interface AuthState {
  role: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<string | null>(() => localStorage.getItem("gh_role"));

  const login = async (username: string, password: string) => {
    const result = await api.login(username, password);
    localStorage.setItem("gh_access_token", result.accessToken);
    localStorage.setItem("gh_refresh_token", result.refreshToken);
    localStorage.setItem("gh_role", result.role);
    setRole(result.role);
  };

  const logout = () => {
    localStorage.removeItem("gh_access_token");
    localStorage.removeItem("gh_refresh_token");
    localStorage.removeItem("gh_role");
    setRole(null);
  };

  const value = useMemo(
    () => ({ role, isAuthenticated: role !== null, login, logout }),
    [role]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
