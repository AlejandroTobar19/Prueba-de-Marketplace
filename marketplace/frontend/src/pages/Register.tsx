import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "BUYER" as "BUYER" | "VENDOR" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await register(form);
      // DECISIÓN: si el usuario eligió VENDOR, lo mandamos directo a crear
      // su tienda — el backend exige tener una Store verificada antes de
      // poder publicar productos (ver ProductsService.create), así que
      // guiamos ese siguiente paso obligatorio en vez de dejarlo perdido
      // en el catálogo general.
      navigate(form.role === "VENDOR" ? "/vendor" : "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al registrarse");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto px-4 py-16">
      <h1 className="font-display text-3xl font-800 uppercase">Crear cuenta</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3">
        <input
          required
          placeholder="Nombre completo"
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          className="w-full border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
        />
        <input
          required
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="w-full border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
        />
        <input
          required
          type="password"
          placeholder="Contraseña (mínimo 8 caracteres)"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="w-full border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
        />

        <div className="flex gap-2">
          {(["BUYER", "VENDOR"] as const).map((role) => (
            <button
              type="button"
              key={role}
              onClick={() => setForm({ ...form, role })}
              className={`flex-1 border rounded-sm py-2 text-sm font-medium transition-colors ${
                form.role === role
                  ? "bg-forest-950 text-chalk-100 border-forest-950"
                  : "border-forest-900/20 text-forest-950/70"
              }`}
            >
              {role === "BUYER" ? "Quiero comprar" : "Quiero vender"}
            </button>
          ))}
        </div>

        {error && <p className="text-danger text-sm">{error}</p>}

        <button
          disabled={isSubmitting}
          className="w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-forest-950 font-semibold py-2.5 rounded-sm transition-colors"
        >
          {isSubmitting ? "Creando cuenta..." : "Crear cuenta"}
        </button>
      </form>

      <p className="text-sm text-forest-950/60 mt-4">
        ¿Ya tenés cuenta?{" "}
        <Link to="/login" className="text-amber-700 font-medium hover:underline">
          Ingresá
        </Link>
      </p>
    </div>
  );
}
