import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api } from "../lib/api";
import { formatMoney } from "../lib/money";
import type { Order } from "../types/domain";

export function Checkout() {
  const { items, totalCents, clear } = useCart();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [address, setAddress] = useState({ street: "", city: "", state: "", zipCode: "", country: "" });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      // DECISIÓN: el body que mandamos calza EXACTO con CheckoutDto en el
      // backend (items: [{productId, quantity}] + los campos de dirección
      // sueltos). No mandamos precios desde el frontend — el backend
      // recalcula todo desde su propia copia de los productos, así un
      // usuario no podría manipular el total editando el JS del cliente.
      const order = await api.post<Order>("/orders/checkout", {
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        ...address,
      });
      clear();
      navigate(`/orders/${order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo procesar el pedido");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (items.length === 0) {
    return <p className="max-w-2xl mx-auto px-4 py-16 text-center text-forest-950/50">No hay nada para pagar.</p>;
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="font-display text-4xl font-800 uppercase">Checkout</h1>
      <p className="text-forest-950/60 mt-1">
        El pago se procesa en modo simulado por ahora — no se realiza ningún cargo real.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3">
        <input
          required
          placeholder="Calle y número"
          value={address.street}
          onChange={(e) => setAddress({ ...address, street: e.target.value })}
          className="w-full border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            required
            placeholder="Ciudad"
            value={address.city}
            onChange={(e) => setAddress({ ...address, city: e.target.value })}
            className="border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
          />
          <input
            required
            placeholder="Provincia / Estado"
            value={address.state}
            onChange={(e) => setAddress({ ...address, state: e.target.value })}
            className="border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            required
            placeholder="Código postal"
            value={address.zipCode}
            onChange={(e) => setAddress({ ...address, zipCode: e.target.value })}
            className="border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
          />
          <input
            required
            placeholder="País"
            value={address.country}
            onChange={(e) => setAddress({ ...address, country: e.target.value })}
            className="border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
          />
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-forest-900/20 mt-4">
          <span className="font-display text-xl font-800 uppercase">Total</span>
          <span className="font-display text-2xl font-800 text-amber-700">{formatMoney(totalCents)}</span>
        </div>

        {error && <p className="text-danger text-sm">{error}</p>}

        <button
          disabled={isSubmitting}
          className="w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-forest-950 font-semibold py-3 rounded-sm transition-colors"
        >
          {isSubmitting ? "Procesando pago simulado..." : "Confirmar pedido"}
        </button>
      </form>
    </div>
  );
}
