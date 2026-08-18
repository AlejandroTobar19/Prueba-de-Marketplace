# Marketplace de Suplementos — Documentación técnica

Backend de un marketplace **multi-vendor** de suplementos, construido con NestJS + Prisma + PostgreSQL.
Este documento explica **qué se construyó, por qué se tomó cada decisión, y cómo correrlo.**

---

## 1. Stack y por qué

| Pieza | Elección | Por qué |
|---|---|---|
| Lenguaje | TypeScript | Tipado estático reduce bugs de "pasé un string donde iba un number" en un dominio con dinero e IDs. |
| Framework backend | NestJS | Estructura modular obligatoria (a diferencia de Express, que te deja hacer cualquier cosa). Buena para que el proyecto crezca sin volverse espagueti. Inyección de dependencias nativa, guards, pipes: todo lo que necesitamos para auth y validación viene incluido. |
| Base de datos | PostgreSQL | Relacional porque el dominio tiene integridad referencial crítica: pedidos que dependen de usuarios y productos, stock que no puede ir negativo, transacciones atómicas en el checkout. |
| ORM | Prisma | Migraciones versionadas, cliente tipado (autocompletado real sobre el schema), queries legibles. |
| Auth | JWT + Passport + bcrypt | Estándar de la industria, sin dependencias exóticas. |
| Pagos | Simulado (aislado en `PaymentsService`) | Pedido explícito: dejamos la puerta abierta para Stripe/MercadoPago sin tocar el resto del sistema. |

---

## 2. Decisión de arquitectura más importante: el modelo multi-vendor

Un carrito puede tener productos de **varios vendedores a la vez**. Si modeláramos todo como un `Order` plano,
mezclaríamos productos de distintas tiendas en un mismo pedido — lo cual rompe pagos (cada vendedor cobra su
parte), envíos (cada vendedor despacha la suya) y estados (uno puede marcar "enviado" mientras otro sigue
"pendiente").

Por eso el modelo tiene tres niveles:

```
Order       → el "carrito pagado" completo del comprador (lo que él ve como "mi pedido")
 └─ SubOrder → el recorte de esa Order que le corresponde a CADA tienda (lo que el vendedor ve)
     └─ OrderItem → los productos individuales
```

Esto es el patrón estándar de marketplaces reales (Amazon, MercadoLibre). El comprador ve "1 pedido"; por dentro
son N sub-pedidos, uno por vendedor, cada uno con su propio estado (`PENDING`, `PAID`, `SHIPPED`...).

Ver el diagrama de arquitectura que generé en la conversación para la vista de módulos.

---

## 3. Decisiones de modelado de datos (`prisma/schema.prisma`)

- **Precio en centavos (`priceCents: Int`)**, no float. Los floats acumulan errores de redondeo con dinero
  (`0.1 + 0.2 !== 0.3` en la mayoría de los lenguajes). Guardar enteros elimina el problema en la raíz.
- **Snapshot de datos en el momento de la compra** (`OrderItem.productName`, `OrderItem.unitPriceCents`,
  `Order.shippingAddress` como JSON). Si el vendedor edita el precio o el nombre de un producto después, el
  historial de pedidos pasados **no debe cambiar retroactivamente**. Guardamos una copia, no una referencia viva.
- **Soft delete en productos** (`isActive: Boolean`), no `DELETE` físico. Un producto ya vendido tiene
  `OrderItem`s apuntando a él por FK; borrarlo de verdad rompería el historial de compras.
- **Un solo modelo `User` con `role: enum`**, no tablas separadas por rol. Un usuario puede ser comprador y
  vendedor a la vez — separar en tablas distintas duplicaría lógica de auth sin necesidad real.
- **`Store` desacoplado de `User`** (relación 1:1 hoy, migrable a N:M después) porque una tienda tiene su propio
  ciclo de vida: verificación por admin, rating, políticas propias — no son solo "datos de perfil" del usuario.

---

## 4. Seguridad: decisiones concretas

- **El rol `ADMIN` nunca se puede auto-asignar** desde el registro público (`RegisterDto` solo acepta
  `BUYER` o `VENDOR`). Un admin se promueve manualmente en la base o por un endpoint protegido aparte.
- **El JWT lleva solo `{ sub, role }`**, nunca email ni nombre. El JWT no está encriptado, solo firmado —
  cualquiera con el token puede decodificar el payload. No metemos ahí nada que no queramos exponer si se filtra.
- **Mensaje de error idéntico** para "email no existe" y "password incorrecta" en login. Si fueran distintos,
  un atacante podría enumerar qué emails están registrados probando uno por uno.
- **El `storeId` de un producto nuevo NUNCA viene del body** — siempre se deriva del usuario autenticado
  (`req.user.userId` → se busca su `Store`). Si aceptáramos un `storeId` del cliente, cualquier vendedor
  podría publicar productos "a nombre de" otra tienda.
- **`ValidationPipe` global con `forbidNonWhitelisted: true`**: cualquier campo extra no declarado en el DTO
  hace que el request entero sea rechazado con 400, en vez de ignorarse en silencio.
- **`select` explícito en cualquier endpoint que devuelva un `User`**, para que el `passwordHash` (aunque sea
  un hash, no texto plano) nunca viaje en una respuesta HTTP.

---

## 5. La operación más delicada: el checkout (`OrdersService.checkout`)

Pasos, en orden:

1. Buscar todos los productos pedidos y validar que existan y tengan stock **antes** de tocar la base.
2. Agrupar los items del carrito **por tienda** — así nacen los `SubOrder`.
3. Ejecutar la creación de `Order` + `SubOrder`s + `OrderItem`s + el descuento de stock **dentro de una única
   transacción de Prisma (`$transaction`)**.
4. El descuento de stock usa `decrement` atómico de la base de datos, no "leo el stock, resto en JS, escribo" —
   eso evitaría una condición de carrera real: dos compradores comprando la última unidad al mismo tiempo.
5. Recién después de confirmada la transacción de inventario, se simula el pago.

**¿Por qué transacción?** Si el paso 3 fallara a mitad de camino (ej: otro comprador se llevó el último stock
justo antes), no queremos una `Order` a medio crear con solo algunos `OrderItem`s. `$transaction` garantiza
"todo o nada": si algo falla, Prisma revierte automáticamente todo lo que se había hecho hasta ese punto.

---

## 6. Cómo correr el proyecto

```bash
# 1. Instalar dependencias
npm install

# 2. Levantar PostgreSQL local con Docker
docker compose up -d

# 3. Copiar variables de entorno
cp .env.example .env
# (editá JWT_SECRET con un valor propio)

# 4. Generar el cliente de Prisma y correr migraciones
npx prisma generate
npx prisma migrate dev --name init

# 5. Poblar con datos de prueba
npm run seed

# 6. Levantar la API en modo desarrollo
npm run start:dev
```

La API queda en `http://localhost:3000`. Usuarios de prueba tras el seed (password para todos: `password123`):

| Email | Rol |
|---|---|
| admin@marketplace.com | ADMIN |
| vendedor@marketplace.com | VENDOR (tienda "NutriMax", ya verificada) |
| comprador@marketplace.com | BUYER |

---

## 7. Endpoints principales

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/auth/register` | — | Alta de usuario (BUYER o VENDOR) |
| POST | `/auth/login` | — | Login, devuelve JWT |
| GET | `/users/me` | JWT | Perfil propio |
| GET | `/products` | — | Catálogo público, con filtros `?categoryId=&storeId=&search=` |
| GET | `/products/:id` | — | Detalle de un producto |
| POST | `/products` | JWT + rol VENDOR | Crear producto (requiere tienda verificada) |
| PATCH/DELETE | `/products/:id` | JWT + ownership | Editar / despublicar producto propio |
| POST | `/stores` | JWT + rol VENDOR | Crear tienda (queda sin verificar) |
| GET | `/stores/:slug` | — | Ver tienda pública y su catálogo |
| PATCH | `/stores/:id/verify` | JWT + rol ADMIN | Verificar tienda |
| POST | `/orders/checkout` | JWT | Checkout multi-vendor |
| GET | `/orders/mine` | JWT | Mis pedidos como comprador |
| GET | `/orders/store/mine` | JWT + tienda propia | Sub-pedidos de mi tienda |
| POST | `/products/:productId/reviews` | JWT | Reseñar (solo si compraste el producto) |

---

## 8. Qué NO se implementó todavía (a propósito) y cómo evolucionarlo

Estas son limitaciones conscientes del MVP, no descuidos. Documento el camino de cada una:

- **Pagos reales**: `PaymentsService.simulatePayment` está diseñado para ser reemplazado sin tocar
  `OrdersService`. El comentario dentro del archivo muestra cómo quedaría con Stripe.
- **Refresh tokens**: hoy el JWT expira en 2h y el usuario debe re-loguearse. Para producción, agregar un
  segundo token de larga duración guardado de forma segura (httpOnly cookie) que permita renovar el access
  token sin pedir password de nuevo.
- **Reserva de stock temporal**: hoy descontamos el stock ANTES de confirmar el pago. Si el pago fallara,
  quedaría un descuento de stock "huérfano" sin venta real. La mejora sería un estado `RESERVED` con expiración
  (ej: 15 minutos) que libera el stock automáticamente si el pago no se confirma.
- **Variantes de producto** (mismo suplemento en sabor vainilla/chocolate o 500g/1kg): hoy no existen. Se
  resolvería con una tabla `ProductVariant` relacionada a `Product`, sin tocar el resto del modelo.
- **Rating agregado de tienda**: se calcularía con una query agregada sobre `Review` vía los productos de esa
  tienda, o cacheado en un campo `avgRating` en `Store` si el volumen de queries lo justifica.
- **Rate limiting / throttling** en endpoints sensibles como `/auth/login`, para mitigar fuerza bruta.
- **Tests**: no incluidos en este MVP por alcance, pero la arquitectura (servicios inyectables, Prisma
  mockeable) está pensada para que agregar tests unitarios de cada `*.service.ts` sea directo con Jest
  (ya viene con el `@nestjs/cli`).

---

## 9. Estructura de carpetas

```
src/
 ├─ auth/          # registro, login, JWT strategy, guards de rol
 ├─ users/         # perfil del usuario autenticado
 ├─ vendors/       # tiendas (crear, verificar, ver catálogo de una tienda)
 ├─ products/      # catálogo, CRUD con ownership
 ├─ categories/     # taxonomía del catálogo
 ├─ orders/        # checkout multi-vendor, historial
 ├─ payments/      # servicio de pago aislado (simulado hoy)
 ├─ reviews/       # reseñas verificadas por compra
 └─ common/        # PrismaService compartido por toda la app
prisma/
 ├─ schema.prisma  # modelo de datos completo, comentado
 └─ seed.ts        # datos de prueba
```

Cada módulo de dominio sigue siempre el mismo patrón: `*.controller.ts` (HTTP) → `*.service.ts` (lógica) →
`dto/*.dto.ts` (validación de entrada). Mantener este patrón consistente es lo que permite que, al crecer el
proyecto, cualquier desarrollador nuevo sepa dónde buscar algo sin tener que preguntar.
