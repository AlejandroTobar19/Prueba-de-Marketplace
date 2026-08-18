# Marketplace de Suplementos — Frontend

React + Vite + TypeScript + TailwindCSS v4, consumiendo la API NestJS del backend.
Este documento asume que ya leíste el README del backend — acá me enfoco en las
decisiones específicas del cliente y en cómo se conecta con lo que ya construimos.

---

## 1. Stack y por qué

| Pieza | Elección | Por qué |
|---|---|---|
| Build tool | Vite | Arranque instantáneo en dev, build de producción rápido. Estándar actual para SPAs de React. |
| Routing | React Router | Rutas declarativas, `<ProtectedRoute>` propio para reflejar los guards del backend en la UI. |
| Estilos | TailwindCSS v4 | Theming vía `@theme` en CSS (no `tailwind.config.js`, que quedó deprecado en v4). Permite mantener la paleta/tipografía en un solo archivo (`src/index.css`). |
| Estado global | React Context (no Redux/Zustand) | Solo dos piezas de estado global (sesión, carrito) — un store externo sería complejidad sin beneficio real a esta escala. |

---

## 2. Decisión de diseño visual

- **Paleta**: verde bosque (`forest`) + blanco tiza (`chalk`) + ámbar mineral (`amber`).
  Deliberadamente distinta del crema+terracota o negro+neón genérico de diseño IA.
- **Tipografía**: `Barlow Condensed` (display, uppercase) + `Inter` (cuerpo).
- **Elemento de firma**: las cards y el detalle de producto usan una estructura tipo
  "Supplement Facts" (`.facts-divider` en `index.css`) — línea gruesa + filas de
  rótulo/valor, igual que una etiqueta nutricional real. Es lo que hace que el
  catálogo no se vea como "otro Shopify más".

---

## 3. Cómo el frontend refleja las decisiones del backend

Esto es la parte más importante de este documento — el frontend **no inventa su
propio modelo**, sigue al pie de la letra lo que ya diseñamos en el backend:

### a) Los tipos (`src/types/domain.ts`) son un espejo del `schema.prisma`
Mismos nombres de campo (`priceCents`, no `price`), mismos enums (`OrderStatus`,
`Role`). Si el backend cambia un campo, se nota inmediatamente como error de
TypeScript en el frontend — el contrato queda autodocumentado en el código.

### b) El carrito se agrupa por tienda, igual que el backend agrupa en `SubOrder`
`CartContext.itemsByStore` reproduce a propósito el mismo agrupamiento que hace
`OrdersService.checkout()` en el backend. Así, el comprador ve desde el carrito
mismo (`Cart.tsx`) el rótulo "se despacha por separado" — es honestidad de UI con
la arquitectura real, no una sorpresa que aparece recién en el checkout.

### c) El checkout no manda precios, solo `productId` + `quantity`
`Checkout.tsx` envía exactamente el shape de `CheckoutDto`. El total se muestra en
el frontend solo a título informativo — la fuente de verdad del precio final es
siempre el backend, que recalcula todo desde su propia copia de los productos. Un
usuario manipulando el JS del cliente no podría pagar un precio distinto al real.

### d) Las rutas protegidas son solo UX, no seguridad real
`ProtectedRoute.tsx` lo dice explícito en su comentario: oculta contenido para
evitar un mal salto de pantalla, pero la autorización real vive en
`@UseGuards(AuthGuard('jwt'), RolesGuard)` del backend. Cualquiera podría llamar a
la API directamente sin pasar por esta UI — por eso el backend nunca confía en el
frontend para decidir qué está permitido.

### e) El panel de vendedor solo muestra `SubOrder`, nunca `Order` completas
`VendorDashboard.tsx` (pestaña "Ventas") consume `GET /orders/store/mine`, que en
el backend ya viene filtrado por `storeId`. Un vendedor nunca ve qué le compró un
usuario a otro vendedor dentro del mismo pedido — la separación de datos ocurre en
el backend, el frontend solo renderiza lo que la API decide mostrarle.

### f) Las reseñas no duplican la validación de "compra verificada"
`ProductDetail.tsx` deja que el backend rechace con su propio mensaje si el
usuario no compró el producto (`ReviewsService.create`), en vez de intentar
adivinar esa regla en el cliente consultando el historial de compras por su
cuenta. Una sola fuente de verdad evita que ambas validaciones queden
desincronizadas con el tiempo.

---

## 4. Estructura de carpetas

```
src/
 ├─ lib/
 │   ├─ api.ts       # cliente HTTP único, adjunta JWT, normaliza errores del backend
 │   └─ money.ts     # único punto de conversión centavos → formato visual
 ├─ context/
 │   ├─ AuthContext.tsx   # sesión, persiste el JWT en localStorage
 │   └─ CartContext.tsx   # carrito en memoria, agrupado por tienda
 ├─ types/
 │   └─ domain.ts    # espejo de prisma/schema.prisma del backend
 ├─ components/
 │   ├─ Navbar.tsx
 │   ├─ ProductCard.tsx    # elemento de firma del diseño
 │   └─ ProtectedRoute.tsx
 └─ pages/
     ├─ Catalog.tsx, ProductDetail.tsx
     ├─ Cart.tsx, Checkout.tsx
     ├─ Login.tsx, Register.tsx
     ├─ OrderHistory.tsx, OrderDetail.tsx
     └─ VendorDashboard.tsx
```

---

## 5. Cómo correrlo

Requiere que el **backend ya esté corriendo** (ver README del backend: Docker
Compose + `npm run start:dev` en el puerto 3000).

```bash
npm install
cp .env.example .env   # ajustá VITE_API_URL si tu backend corre en otro puerto
npm run dev
```

La app queda en `http://localhost:5173`.

---

## 6. Qué falta (a propósito) y cómo evolucionarlo

- **Panel de administración**: hoy `PATCH /stores/:id/verify` existe en el
  backend pero no hay UI para que un ADMIN vea la lista de tiendas pendientes y
  las apruebe. Se resolvería con una página `/admin` que consuma un futuro
  `GET /stores?isVerified=false` (endpoint a agregar en el backend).
- **Edición/despublicación de productos** desde el panel de vendedor: el backend
  ya expone `PATCH`/`DELETE /products/:id`, falta la UI en `VendorDashboard.tsx`.
- **Direcciones guardadas**: el checkout pide la dirección en texto plano cada
  vez. El backend ya tiene el modelo `Address` — se conectaría agregando un
  selector de direcciones guardadas antes del formulario libre.
- **Optimistic UI en el carrito**: hoy todo el estado del carrito vive en memoria
  (se pierde al refrescar). Persistirlo en `localStorage` es un cambio acotado a
  `CartContext.tsx`, sin tocar el resto de la app.
