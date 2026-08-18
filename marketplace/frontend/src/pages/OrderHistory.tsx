import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import type { Order } from "../types/domain";
import { formatMoney } from "../lib/money";

export function OrderHistory() {
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    api.get<Order[]>("/orders/mine").then(setOrders);
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="font-display text-4xl font-800 uppercase">Mis pedidos</h1>

      {!orders ? (
        <p className="text-forest-950/50 mt-6">Cargando...</p>
      ) : orders.length === 0 ? (
        <p className="text-forest-950/50 mt-6">Todavía no hiciste ningún pedido.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="block bg-white border border-forest-900/10 hover:border-forest-900/30 rounded-sm p-4 transition-colors"
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-medium">Pedido #{order.id.slice(0, 8)}</p>
                  <p className="text-sm text-forest-950/60">
                    {new Date(order.createdAt).toLocaleDateString("es-AR")} ·{" "}
                    {order.subOrders.length} {order.subOrders.length === 1 ? "vendedor" : "vendedores"}
                  </p>
                </div>
                <p className="font-display text-xl font-800 text-amber-700">{formatMoney(order.totalCents)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
