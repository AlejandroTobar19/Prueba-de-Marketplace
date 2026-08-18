// =============================================================================
// Tipos del dominio — DECISIÓN: estos tipos son un espejo deliberado del
// prisma/schema.prisma del backend (mismos nombres de campo, mismos enums).
// Esto no es casualidad: si el frontend usara su propio vocabulario
// (ej: "total" en vez de "totalCents"), cualquier cambio en la API obligaría
// a traducir mentalmente entre "lo que manda el backend" y "lo que consume
// el frontend" — una fuente constante de bugs sutiles. Mantenerlos idénticos
// hace que el contrato API quede autodocumentado en el código del cliente.
// =============================================================================

export type Role = "BUYER" | "VENDOR" | "ADMIN";

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface Store {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  isVerified: boolean;
  isActive: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Product {
  id: string;
  storeId: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  currency: string;
  stock: number;
  imageUrl: string | null;
  isActive: boolean;
  brand: string | null;
  servingSize: string | null;
  servingsPerContainer: number | null;
  ingredients: string | null;
  store?: { name: string; slug: string };
  category?: Category;
  reviews?: Review[];
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user?: { fullName: string };
}

// DECISIÓN: reflejamos acá el mismo modelo Order → SubOrder → OrderItem del
// backend, en vez de "aplanar" todo en un solo objeto en el frontend. Si lo
// aplanáramos, perderíamos la agrupación por vendedor al mostrarle al
// comprador "tu pedido de NutriMax va enviado, el de otro vendedor no" —
// que es exactamente la razón de ser de ese modelo en el backend.
export type OrderStatus = "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  unitPriceCents: number;
  quantity: number;
}

export interface SubOrder {
  id: string;
  storeId: string;
  status: OrderStatus;
  subtotalCents: number;
  items: OrderItem[];
  store?: { name: string };
}

export interface Order {
  id: string;
  totalCents: number;
  currency: string;
  createdAt: string;
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  subOrders: SubOrder[];
  payment?: { status: string; provider: string } | null;
}

// Carrito: SOLO vive en el frontend (React state), nunca en el backend hasta
// el momento del checkout. El backend no tiene noción de "carrito" — recibe
// directamente la lista de items en POST /orders/checkout.
export interface CartItem {
  product: Product;
  quantity: number;
}
