import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { api } from "../lib/api";
import type { AuthResponse, User } from "../types/domain";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; fullName: string; role: "BUYER" | "VENDOR" }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Al montar la app, si hay un token guardado, intentamos recuperar el
  // perfil (GET /users/me). Esto sostiene la sesión al refrescar la página
  // sin necesidad de volver a mandar email/password.
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      setIsLoading(false);
      return;
    }
    api
      .get<User>("/users/me")
      .then(setUser)
      .catch(() => localStorage.removeItem("accessToken")) // token vencido o inválido
      .finally(() => setIsLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const res = await api.post<AuthResponse>("/auth/login", { email, password }, false);
    localStorage.setItem("accessToken", res.accessToken);
    setUser(res.user);
  }

  async function register(data: { email: string; password: string; fullName: string; role: "BUYER" | "VENDOR" }) {
    const res = await api.post<AuthResponse>("/auth/register", data, false);
    localStorage.setItem("accessToken", res.accessToken);
    setUser(res.user);
  }

  function logout() {
    localStorage.removeItem("accessToken");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
