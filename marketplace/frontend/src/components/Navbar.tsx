import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export function Navbar() {
  const { user, logout } = useAuth();
  const { items } = useCart();
  const navigate = useNavigate();
  const cartCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <header className="bg-forest-950 text-chalk-100 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="font-display text-2xl font-800 tracking-wide uppercase">
          Suple<span className="text-amber-600">market</span>
        </Link>

        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link to="/" className="hover:text-amber-600 transition-colors">
            Catálogo
          </Link>

          {/* DECISIÓN: los links de "mi tienda" solo se renderizan si el
              rol del usuario es VENDOR — el mismo control que hace el
              backend con @Roles('VENDOR') en el guard, replicado en la UI
              para no mostrar acciones que la API de todos modos rechazaría. */}
          {user?.role === "VENDOR" && (
            <Link to="/vendor" className="hover:text-amber-600 transition-colors">
              Mi tienda
            </Link>
          )}
          {user?.role === "ADMIN" && (
            <Link to="/admin" className="hover:text-amber-600 transition-colors">
              Administración
            </Link>
          )}

          {user && (
            <Link to="/orders" className="hover:text-amber-600 transition-colors">
              Mis pedidos
            </Link>
          )}

          <Link to="/cart" className="relative hover:text-amber-600 transition-colors">
            Carrito
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-3 bg-amber-600 text-forest-950 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <button
              onClick={() => {
                logout();
                navigate("/");
              }}
              className="text-chalk-200/70 hover:text-amber-600 transition-colors"
            >
              Salir ({user.fullName.split(" ")[0]})
            </button>
          ) : (
            <Link to="/login" className="bg-amber-600 text-forest-950 px-4 py-1.5 rounded-sm font-semibold hover:bg-amber-700 transition-colors">
              Ingresar
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
