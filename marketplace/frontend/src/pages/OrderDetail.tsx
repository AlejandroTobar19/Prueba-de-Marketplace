import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../lib/api";
import type { Order, OrderStatus } from "../types/domain";
import { formatMoney } from "../lib/money";

// DECISIÓN: traducimos los estados del enum OrderStatus del backend a
// texto + color, en un solo mapa. Si el backend agrega un estado nuevo,
// este es el único lugar que hay que tocar en el frontend.
const STATUS_LABEL: Record<OrderStatus, { label: string; className: string }> = {
  PENDING: { label: "Pendiente", className: "bg-forest-900/10 text-forest-900" },
  PAID: { label: "Pagado", className: "bg-amber-600/15 text-amber-700" },
  SHIPPED: { label: "Enviado", className: "bg-forest-700/15 text-forest-700" },
  DELIVERED: { label: "Entregado", className: "bg-forest-950/15 text-forest-950" },
  CANCELLED: { label: "Cancelado", className: "bg-danger/15 text-danger" },
};

export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (id) api.get<Order>(`/orders/${id}`).then(setOrder);
  }, [id]);

  if (!order) return <p className="max-w-3xl mx-auto px-4 py-10 text-forest-950/50">Cargando pedido...</p>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <Link to="/orders" className="text-sm text-forest-700 hover:text-amber-700">
        ← Mis pedidos
      </Link>

      <div className="flex justify-between items-baseline mt-4">
        <h1 className="font-display text-3xl font-800 uppercase">Pedido #{order.id.slice(0, 8)}</h1>
        {order.payment && (
          <span
            className={`text-xs px-2 py-1 rounded-sm font-semibold ${
              order.payment.status === "SIMULATED_SUCCESS" ? "bg-forest-700/15 text-forest-700" : "bg-danger/15 text-danger"
            }`}
          >
            {order.payment.status === "SIMULATED_SUCCESS" ? "Pago simulado aprobado" : "Pago simulado rechazado"}
          </span>
        )}
      </div>

      <p className="text-forest-950/60 text-sm mt-1">
        {order.shippingAddress.street}, {order.shippingAddress.city}, {order.shippingAddress.state} —{" "}
        {order.shippingAddress.country}
      </p>

      {/* Cada SubOrder se muestra como un bloque independiente, con su
          propio estado — esto es intencional: en multi-vendor, un pedido
          "de un vendedor" puede estar Enviado mientras otro dentro del
          mismo Order sigue Pendiente. Mostrarlo unificado sería engañoso. */}
      <div className="mt-6 space-y-4">
        {order.subOrders.map((sub) => (
          <div key={sub.id} className="bg-white border border-forest-900/10 rounded-sm p-4">
            <div className="flex justify-between items-center">
              <p className="text-xs uppercase tracking-wide text-forest-700 font-semibold">
                {sub.store?.name ?? "Vendedor"}
              </p>
              <span className={`text-xs px-2 py-0.5 rounded-sm font-medium ${STATUS_LABEL[sub.status].className}`}>
                {STATUS_LABEL[sub.status].label}
              </span>
            </div>
            <div className="mt-2 divide-y divide-forest-900/10">
              {sub.items.map((item) => (
                <div key={item.id} className="flex justify-between py-2 text-sm">
                  <span>
                    {item.productName} × {item.quantity}
                  </span>
                  <span className="font-medium">{formatMoney(item.unitPriceCents * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-2 pt-2 border-t border-forest-900/10 text-sm font-semibold">
              <span>Subtotal</span>
              <span>{formatMoney(sub.subtotalCents)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center mt-6 pt-4 border-t border-forest-900/20">
        <span className="font-display text-xl font-800 uppercase">Total del pedido</span>
        <span className="font-display text-2xl font-800 text-amber-700">{formatMoney(order.totalCents)}</span>
      </div>
    </div>
  );
}
