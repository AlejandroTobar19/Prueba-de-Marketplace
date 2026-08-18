// =============================================================================
// Cliente API — un único punto de entrada a la API NestJS.
// =============================================================================
// DECISIÓN: centralizamos TODO fetch en este archivo, en vez de hacer
// `fetch()` directo desde cada componente. Motivos:
//  1. El token JWT se adjunta en un solo lugar — si mañana cambia el header
//     (ej: de "Bearer" a otro esquema), se edita una vez, no en 15 componentes.
//  2. El manejo de errores del backend (que siempre responde con
//     { message, statusCode } gracias al formato estándar de excepciones de
//     Nest) queda unificado, así los componentes reciben un Error de JS
//     normal con el mensaje correcto en vez de tener que parsear la
//     respuesta ellos mismos.
//  3. Si agregamos refresh tokens en el futuro (mencionado como mejora en el
//     README del backend), este es el único lugar donde se implementaría
//     el retry automático tras un 401.
// =============================================================================

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

function getToken(): string | null {
  return localStorage.getItem("accessToken");
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean; // si es true, adjunta el JWT (default: true)
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true } = options;

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  // El backend (ValidationPipe + excepciones de Nest) siempre responde
  // errores como { message: string | string[], statusCode: number }.
  // Normalizamos acá para que el resto de la app solo maneje `Error`.
  if (!res.ok) {
    const errorBody = await res.json().catch(() => null);
    const message = Array.isArray(errorBody?.message)
      ? errorBody.message.join(", ")
      : errorBody?.message || "Ocurrió un error inesperado";
    throw new Error(message);
  }

  // Los endpoints DELETE/algunas mutaciones pueden no devolver body
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  get: <T>(path: string, auth = true) => request<T>(path, { method: "GET", auth }),
  post: <T>(path: string, body?: unknown, auth = true) => request<T>(path, { method: "POST", body, auth }),
  patch: <T>(path: string, body?: unknown, auth = true) => request<T>(path, { method: "PATCH", body, auth }),
  delete: <T>(path: string, auth = true) => request<T>(path, { method: "DELETE", auth }),
};
