import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Product, Store, SubOrder } from "../types/domain";
import { formatMoney } from "../lib/money";

export function VendorDashboard() {
  const [store, setStore] = useState<Store | null | "loading">("loading");
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<SubOrder[]>([]);
  const [tab, setTab] = useState<"products" | "sales">("products");

  useEffect(() => {
    // GET /stores/mine devuelve 404 si el usuario todavía no creó su
    // tienda — lo tratamos como "no tiene tienda" en vez de un error real.
    api
      .get<Store>("/stores/mine")
      .then((s) => setStore(s))
      .catch(() => setStore(null));
  }, []);

  useEffect(() => {
    if (store && store !== "loading") {
      api.get<Product[]>(`/products?storeId=${store.id}`, false).then(setProducts);
      api.get<SubOrder[]>("/orders/store/mine").then(setSales);
    }
  }, [store]);

  if (store === "loading") return <p className="max-w-4xl mx-auto px-4 py-10 text-forest-950/50">Cargando...</p>;

  if (!store) return <CreateStoreForm onCreated={setStore} />;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="font-display text-4xl font-800 uppercase">{store.name}</h1>
          {!store.isVerified && (
            <p className="text-sm text-amber-700 bg-amber-600/10 inline-block px-2 py-1 rounded-sm mt-2">
              Tu tienda está pendiente de verificación por el equipo de administración. No podés publicar
              productos hasta que sea aprobada.
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-4 mt-6 border-b border-forest-900/15">
        <button
          onClick={() => setTab("products")}
          className={`pb-2 text-sm font-semibold ${tab === "products" ? "border-b-2 border-amber-600 text-forest-950" : "text-forest-950/50"}`}
        >
          Productos
        </button>
        <button
          onClick={() => setTab("sales")}
          className={`pb-2 text-sm font-semibold ${tab === "sales" ? "border-b-2 border-amber-600 text-forest-950" : "text-forest-950/50"}`}
        >
          Ventas
        </button>
      </div>

      {tab === "products" ? (
        <ProductsTab store={store} products={products} setProducts={setProducts} />
      ) : (
        <SalesTab sales={sales} />
      )}
    </div>
  );
}

function CreateStoreForm({ onCreated }: { onCreated: (s: Store) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const store = await api.post<Store>("/stores", { name, description });
      onCreated(store);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la tienda");
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <h1 className="font-display text-3xl font-800 uppercase">Creá tu tienda</h1>
      <p className="text-forest-950/60 mt-1 text-sm">
        Después de crearla, un administrador la revisa antes de que puedas publicar productos.
      </p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-3">
        <input
          required
          placeholder="Nombre de la tienda"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
        />
        <textarea
          placeholder="Descripción (opcional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full border border-forest-900/20 rounded-sm px-3 py-2 bg-white"
          rows={3}
        />
        {error && <p className="text-danger text-sm">{error}</p>}
        <button className="w-full bg-forest-950 text-chalk-100 font-semibold py-2.5 rounded-sm hover:bg-forest-900">
          Crear tienda
        </button>
      </form>
    </div>
  );
}

function ProductsTab({
  store,
  products,
  setProducts,
}: {
  store: Store;
  products: Product[];
  setProducts: (p: Product[]) => void;
}) {
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="mt-6">
      <button
        onClick={() => setShowForm(!showForm)}
        disabled={!store.isVerified}
        className="bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-forest-950 font-semibold px-4 py-2 rounded-sm text-sm"
      >
        {showForm ? "Cancelar" : "+ Publicar producto"}
      </button>

      {showForm && (
        <NewProductForm
          onCreated={(p) => {
            setProducts([p, ...products]);
            setShowForm(false);
          }}
        />
      )}

      <div className="mt-6 space-y-2">
        {products.map((p) => (
          <div key={p.id} className="flex justify-between items-center bg-white border border-forest-900/10 rounded-sm p-3">
            <div>
              <p className="font-medium">{p.name}</p>
              <p className="text-sm text-forest-950/60">Stock: {p.stock}</p>
            </div>
            <p className="font-display text-lg font-800 text-amber-700">{formatMoney(p.priceCents)}</p>
          </div>
        ))}
        {products.length === 0 && <p className="text-forest-950/50 text-sm">Todavía no publicaste productos.</p>}
      </div>
    </div>
  );
}

function NewProductForm({ onCreated }: { onCreated: (p: Product) => void }) {
  const [form, setForm] = useState({ name: "", description: "", categoryId: "", priceCents: 0, stock: 0, brand: "" });
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get<{ id: string; name: string }[]>("/categories", false).then(setCategories);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      // DECISIÓN: el precio se ingresa en la UI como pesos/dólares pero se
      // convierte a centavos ANTES de mandarlo — el contrato con la API
      // (CreateProductDto.priceCents) espera enteros en centavos, igual que
      // documentamos en el backend para evitar errores de redondeo.
      const product = await api.post<Product>("/products", { ...form, priceCents: Math.round(form.priceCents * 100) });
      onCreated(product);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear el producto");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 bg-white border border-forest-900/10 rounded-sm p-4 space-y-2 max-w-md">
      <input required placeholder="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-forest-900/20 rounded-sm px-3 py-2" />
      <textarea required placeholder="Descripción" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-forest-900/20 rounded-sm px-3 py-2" rows={2} />
      <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full border border-forest-900/20 rounded-sm px-3 py-2">
        <option value="">Seleccionar categoría</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <input required type="number" step="0.01" placeholder="Precio" value={form.priceCents || ""} onChange={(e) => setForm({ ...form, priceCents: Number(e.target.value) })} className="border border-forest-900/20 rounded-sm px-3 py-2" />
        <input required type="number" placeholder="Stock" value={form.stock || ""} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} className="border border-forest-900/20 rounded-sm px-3 py-2" />
      </div>
      <input placeholder="Marca (opcional)" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="w-full border border-forest-900/20 rounded-sm px-3 py-2" />
      {error && <p className="text-danger text-sm">{error}</p>}
      <button className="bg-forest-950 text-chalk-100 font-semibold px-4 py-2 rounded-sm text-sm hover:bg-forest-900">Publicar</button>
    </form>
  );
}

function SalesTab({ sales }: { sales: SubOrder[] }) {
  return (
    <div className="mt-6 space-y-2">
      {/* DECISIÓN reflejada acá: el vendedor ve SubOrders, no Orders
          completas. Nunca podría ver qué compró un comprador a OTRO
          vendedor dentro del mismo pedido — el backend ya garantiza esto
          filtrando por storeId en OrdersService.findAllForStore(). */}
      {sales.length === 0 ? (
        <p className="text-forest-950/50 text-sm">Todavía no tenés ventas.</p>
      ) : (
        sales.map((sale) => (
          <div key={sale.id} className="bg-white border border-forest-900/10 rounded-sm p-3">
            <div className="flex justify-between text-sm">
              <span className="font-medium">{sale.items.map((i) => `${i.productName} ×${i.quantity}`).join(", ")}</span>
              <span className="font-semibold">{formatMoney(sale.subtotalCents)}</span>
            </div>
            <span className="text-xs text-forest-700 uppercase font-semibold">{sale.status}</span>
          </div>
        ))
      )}
    </div>
  );
}
