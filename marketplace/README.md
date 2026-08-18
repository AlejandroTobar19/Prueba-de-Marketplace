# Marketplace de Suplementos

Monorepo con el backend (NestJS + Prisma + PostgreSQL) y el frontend (React +
Vite + TailwindCSS) del marketplace multi-vendor de suplementos.

```
marketplace/
 ├─ backend/    # API NestJS — ver backend/README.md para el detalle completo
 └─ frontend/   # SPA React — ver frontend/README.md para el detalle completo
```

DECISIÓN: es un monorepo de carpetas simples, sin herramientas como
Turborepo/Nx/pnpm workspaces. Para el tamaño actual del proyecto (dos paquetes,
sin código compartido entre ambos todavía), esas herramientas agregarían
configuración sin un beneficio real — cada carpeta se instala y corre de forma
completamente independiente, como si fueran dos repos. Si en el futuro
aparece código compartido (ej: los mismos tipos TypeScript usados en frontend
y en un SDK propio), ahí sí conviene migrar a un workspace real; hoy sería
complejidad prematura.

## Cómo levantar todo el sistema de punta a punta

### 1. Backend

```bash
cd backend
npm install
docker compose up -d          # levanta PostgreSQL local
cp .env.example .env          # editar JWT_SECRET
npx prisma generate
npx prisma migrate dev --name init
npm run seed                  # datos de prueba (admin, vendedor, comprador)
npm run start:dev             # API en http://localhost:3000
```

### 2. Frontend (en otra terminal)

```bash
cd frontend
npm install
cp .env.example .env          # por defecto ya apunta a localhost:3000
npm run dev                   # app en http://localhost:5173
```

Con ambos corriendo, entrás a `http://localhost:5173` y usás cualquiera de los
usuarios de prueba del seed (password `password123` para todos):

| Email | Rol |
|---|---|
| admin@marketplace.com | ADMIN |
| vendedor@marketplace.com | VENDOR (tienda "NutriMax", ya verificada) |
| comprador@marketplace.com | BUYER |

## Documentación detallada

Cada decisión de arquitectura, seguridad y diseño está documentada en el
README de su propia carpeta:

- **[backend/README.md](./backend/README.md)** — modelo de datos, decisiones
  de seguridad, el checkout transaccional multi-vendor, endpoints.
- **[frontend/README.md](./frontend/README.md)** — decisiones de diseño
  visual, y cómo cada pantalla refleja específicamente las decisiones
  tomadas en el backend (tipos espejo, agrupación por tienda, etc).
