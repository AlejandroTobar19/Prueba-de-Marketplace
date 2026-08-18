import { createContext, useContext, useState, type ReactNode } from "react";
import type { CartItem, Product } from "../types/domain";

interface CartContextValue {
  items: CartItem[];
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  totalCents: number;
  // DECISIÓN: exponemos el carrito ya agrupado por tienda desde este
  // contexto, en vez de que cada componente (Cart.tsx, Checkout.tsx) haga
  // su propio agrupamiento. Esto refleja a propósito lo que el backend hace
  // en OrdersService.checkout() (agrupar por storeId → SubOrder): mostrarle
  // al comprador desde el carrito mismo "esto se divide en pedidos por
  // vendedor" evita sorpresas en el checkout — es honestidad de UI con la
  // arquitectura real del sistema.
  itemsByStore: { storeId: string; storeName: string; items: CartItem[]; subtotalCents: number }[];
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  function addItem(product: Product, quantity = 1) {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        // Tope al stock disponible: evita que el usuario agregue más
        // unidades de las que el backend luego va a rechazar en el checkout.
        const newQty = Math.min(existing.quantity + quantity, product.stock);
        return prev.map((i) => (i.product.id === product.id ? { ...i, quantity: newQty } : i));
      }
      return [...prev, { product, quantity: Math.min(quantity, product.stock) }];
    });
  }

  function removeItem(productId: string) {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }

  function updateQuantity(productId: string, quantity: number) {
    if (quantity <= 0) return removeItem(productId);
    setItems((prev) => prev.map((i) => (i.product.id === productId ? { ...i, quantity } : i)));
  }

  function clear() {
    setItems([]);
  }

  const totalCents = items.reduce((sum, i) => sum + i.product.priceCents * i.quantity, 0);

  const itemsByStore = Object.values(
    items.reduce<Record<string, { storeId: string; storeName: string; items: CartItem[]; subtotalCents: number }>>(
      (acc, item) => {
        const storeId = item.product.storeId;
        const storeName = item.product.store?.name ?? "Tienda";
        if (!acc[storeId]) acc[storeId] = { storeId, storeName, items: [], subtotalCents: 0 };
        acc[storeId].items.push(item);
        acc[storeId].subtotalCents += item.product.priceCents * item.quantity;
        return acc;
      },
      {},
    ),
  );

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQuantity, clear, totalCents, itemsByStore }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de <CartProvider>");
  return ctx;
}
