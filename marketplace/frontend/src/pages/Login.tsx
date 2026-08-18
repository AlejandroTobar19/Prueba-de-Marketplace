import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      // DECISIÓN: mostramos el mensaje que manda el backend tal cual.
      // Recordá que AuthService.login() devuelve deliberadamente el MISMO
      // mensaje genérico ("Credenciales inválidas") tanto si el email no
      // existe como si la password es incorrecta — no lo reinterpretamos
      // ni lo hacemos más específico en el frontend, porque eso rompería
      // la protección anti-enumeración de emails que se diseñó en el backend.
      setError(err instanceof Error ? err.message : "Error al iniciar sesión");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto px-4 py-16">
      <h1 className="font-display text-3xl font-800 uppercase">Ingresar</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3">
        <input
          required
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
        />
        <input
          required
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
        />
        {error && <p className="text-danger text-sm">{error}</p>}
        <button
          disabled={isSubmitting}
          className="w-full bg-forest-950 hover:bg-forest-900 disabled:opacity-60 text-chalk-100 font-semibold py-2.5 rounded-sm transition-colors"
        >
          {isSubmitting ? "Ingresando..." : "Ingresar"}
        </button>
      </form>

      <p className="text-sm text-forest-950/60 mt-4">
        ¿No tenés cuenta?{" "}
        <Link to="/register" className="text-amber-700 font-medium hover:underline">
          Registrate
        </Link>
      </p>
    </div>
  );
}
