import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../types/domain";

/**
 * DECISIÓN IMPORTANTE de seguridad: este componente NO es la protección
 * real del sistema — es una mejora de UX (evita que alguien navegue
 * manualmente a /vendor y vea un flash de contenido antes de que la API
 * responda 403). La autorización REAL vive en el backend, en
 * @UseGuards(AuthGuard('jwt'), RolesGuard) + @Roles(...), exactamente como
 * documentamos en el README del backend. Nunca hay que confiar en que el
 * frontend "esconda" un botón como medida de seguridad: cualquiera puede
 * llamar a la API directamente sin pasar por esta UI.
 */
export function ProtectedRoute({ children, requiredRole }: { children: ReactNode; requiredRole?: Role }) {
  const { user, isLoading } = useAuth();

  if (isLoading) return null; // evita un parpadeo a /login mientras se resuelve la sesión

  if (!user) return <Navigate to="/login" replace />;
  if (requiredRole && user.role !== requiredRole) return <Navigate to="/" replace />;

  return <>{children}</>;
}
