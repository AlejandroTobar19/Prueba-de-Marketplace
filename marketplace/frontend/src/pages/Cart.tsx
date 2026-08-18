import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { formatMoney } from "../lib/money";
import { useAuth } from "../context/AuthContext";

export function Cart() {
  const { items, itemsByStore, updateQuantity, removeItem, totalCents } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-800 uppercase">Tu carrito está vacío</h1>
        <Link to="/" className="text-amber-700 font-medium mt-3 inline-block hover:underline">
          Ir al catálogo →
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="font-display text-4xl font-800 uppercase">Tu carrito</h1>

      {/* DECISIÓN de UX: mostramos el carrito agrupado por tienda, con un
          rótulo explícito de "se despacha por separado". Esto es honesto
          con la arquitectura real: en el backend, cada grupo se convertirá
          en un SubOrder independiente con su propio estado de envío (ver
          OrdersService.checkout). Ocultar esto en la UI generaría una
          expectativa equivocada de "un solo paquete". */}
      <div className="mt-6 space-y-6">
        {itemsByStore.map((group) => (
          <div key={group.storeId} className="bg-white border border-forest-900/10 rounded-sm p-4">
            <div className="flex justify-between items-baseline">
              <p className="text-xs uppercase tracking-wide text-forest-700 font-semibold">
                Vendido por {group.storeName} · se despacha por separado
              </p>
              <p className="text-sm font-medium">{formatMoney(group.subtotalCents)}</p>
            </div>

            <div className="mt-3 divide-y divide-forest-900/10">
              {group.items.map((item) => (
                <div key={item.product.id} className="flex items-center gap-4 py-3">
                  <div className="flex-1">
                    <p className="font-medium">{item.product.name}</p>
                    <p className="text-sm text-forest-950/60">{formatMoney(item.product.priceCents)} c/u</p>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={item.product.stock}
                    value={item.quantity}
                    onChange={(e) => updateQuantity(item.product.id, Number(e.target.value))}
                    className="w-16 border border-forest-900/20 rounded-sm px-2 py-1 text-center"
                  />
                  <button
                    onClick={() => removeItem(item.product.id)}
                    className="text-sm text-danger hover:underline"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex justify-between items-center border-t border-forest-900/20 pt-4">
        <span className="font-display text-2xl font-800 uppercase">Total</span>
        <span className="font-display text-3xl font-800 text-amber-700">{formatMoney(totalCents)}</span>
      </div>

      <button
        onClick={() => navigate(user ? "/checkout" : "/login")}
        className="w-full mt-4 bg-forest-950 hover:bg-forest-900 text-chalk-100 font-semibold py-3 rounded-sm transition-colors"
      >
        {user ? "Continuar al checkout" : "Iniciar sesión para continuar"}
      </button>
    </div>
  );
}
