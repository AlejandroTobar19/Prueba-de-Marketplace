import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Category, Product } from "../types/domain";
import { ProductCard } from "../components/ProductCard";

export function Catalog() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // GET /categories no requiere auth — el backend la deja pública a
  // propósito, igual que /products (ver comentario en ProductsController).
  useEffect(() => {
    api.get<Category[]>("/categories", false).then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setIsLoading(true);
    const params = new URLSearchParams();
    if (categoryId) params.set("categoryId", categoryId);
    if (search) params.set("search", search);
    api
      .get<Product[]>(`/products?${params.toString()}`, false)
      .then(setProducts)
      .finally(() => setIsLoading(false));
  }, [categoryId, search]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="font-display text-4xl font-800 uppercase text-forest-950">Catálogo</h1>
      <p className="text-forest-950/60 mt-1">Suplementos de múltiples vendedores verificados.</p>

      <div className="flex gap-3 mt-6 flex-wrap">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar producto..."
          className="border border-forest-900/20 rounded-sm px-3 py-2 flex-1 min-w-48 bg-white focus:outline-none focus:border-forest-900"
        />
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="border border-forest-900/20 rounded-sm px-3 py-2 bg-white focus:outline-none focus:border-forest-900"
        >
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <p className="mt-10 text-forest-950/50">Cargando catálogo...</p>
      ) : products.length === 0 ? (
        <p className="mt-10 text-forest-950/50">No encontramos productos con esos filtros.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 mt-8">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
