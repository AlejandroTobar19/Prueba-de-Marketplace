import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../lib/api";
import type { Product } from "../types/domain";
import { formatMoney } from "../lib/money";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const { addItem } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    if (!id) return;
    api.get<Product>(`/products/${id}`, false).then(setProduct);
  }, [id]);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setReviewError("");
    try {
      // DECISIÓN reflejada acá: el backend rechaza esto con 400 si el
      // usuario no compró el producto (ver ReviewsService.create). No
      // intentamos "adivinar" esa validación en el frontend porque
      // requeriría duplicar la consulta de historial de compras — dejamos
      // que la API sea la única fuente de verdad y mostramos su mensaje.
      await api.post(`/products/${id}/reviews`, { rating: reviewRating, comment: reviewComment });
      const updated = await api.get<Product>(`/products/${id}`, false);
      setProduct(updated);
      setReviewComment("");
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : "No se pudo enviar la reseña");
    }
  }

  if (!product) return <p className="max-w-4xl mx-auto px-4 py-10 text-forest-950/50">Cargando...</p>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <Link to="/" className="text-sm text-forest-700 hover:text-amber-700">
        ← Volver al catálogo
      </Link>

      <div className="grid md:grid-cols-2 gap-10 mt-6">
        <div className="aspect-square bg-chalk-200 rounded-sm flex items-center justify-center">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover rounded-sm" />
          ) : (
            <span className="font-display text-5xl text-forest-900/20 uppercase">{product.brand ?? "Suple"}</span>
          )}
        </div>

        <div>
          <Link to={`/stores/${product.store?.slug}`} className="text-sm uppercase tracking-wide text-forest-700 font-medium hover:text-amber-700">
            {product.store?.name}
          </Link>
          <h1 className="font-display text-4xl font-800 uppercase leading-tight mt-1">{product.name}</h1>
          <p className="font-display text-3xl font-800 text-amber-700 mt-3">
            {formatMoney(product.priceCents, product.currency)}
          </p>

          <p className="text-forest-950/80 mt-4 leading-relaxed">{product.description}</p>

          {/* Panel de "Supplement Facts" — mismo lenguaje visual que la
              card del catálogo, aquí con más detalle */}
          <div className="facts-divider mt-6 pt-2 text-sm max-w-sm">
            <h3 className="font-display font-700 uppercase text-base mb-1">Información del producto</h3>
            {[
              ["Marca", product.brand],
              ["Tamaño de porción", product.servingSize],
              ["Porciones por envase", product.servingsPerContainer],
              ["Ingredientes", product.ingredients],
            ]
              .filter(([, v]) => v)
              .map(([label, value]) => (
                <div key={label as string} className="flex justify-between gap-4 border-b border-forest-950/10 py-1.5">
                  <span className="text-forest-950/60">{label}</span>
                  <span className="font-medium text-right">{value}</span>
                </div>
              ))}
          </div>

          <div className="flex items-center gap-3 mt-6">
            <input
              type="number"
              min={1}
              max={product.stock}
              value={quantity}
              onChange={(e) => setQuantity(Math.min(Number(e.target.value), product.stock))}
              className="w-20 border border-forest-900/20 rounded-sm px-2 py-2 text-center"
              disabled={product.stock === 0}
            />
            <button
              onClick={() => {
                addItem(product, quantity);
                setAdded(true);
                setTimeout(() => setAdded(false), 1500);
              }}
              disabled={product.stock === 0}
              className="bg-amber-600 hover:bg-amber-700 disabled:bg-forest-900/20 text-forest-950 font-semibold px-6 py-2.5 rounded-sm transition-colors"
            >
              {product.stock === 0 ? "Sin stock" : added ? "¡Agregado!" : "Agregar al carrito"}
            </button>
          </div>
        </div>
      </div>

      <section className="mt-14 max-w-2xl">
        <h2 className="font-display text-2xl font-800 uppercase">Reseñas</h2>

        {product.reviews && product.reviews.length > 0 ? (
          <div className="mt-4 space-y-4">
            {product.reviews.map((r) => (
              <div key={r.id} className="border-b border-forest-900/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="text-amber-600 font-bold">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                  <span className="text-sm text-forest-950/60">{r.user?.fullName}</span>
                </div>
                {r.comment && <p className="text-forest-950/80 mt-1">{r.comment}</p>}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-forest-950/50 mt-3">Todavía no hay reseñas para este producto.</p>
        )}

        {user && (
          <form onSubmit={submitReview} className="mt-6 bg-white border border-forest-900/10 rounded-sm p-4">
            <p className="text-sm font-medium mb-2">Dejar una reseña (solo si compraste este producto)</p>
            <select
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="border border-forest-900/20 rounded-sm px-2 py-1.5 mb-2"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} estrellas
                </option>
              ))}
            </select>
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Contanos tu experiencia..."
              className="w-full border border-forest-900/20 rounded-sm px-3 py-2 mt-1"
              rows={2}
            />
            {reviewError && <p className="text-danger text-sm mt-1">{reviewError}</p>}
            <button className="mt-2 bg-forest-900 text-chalk-100 px-4 py-2 rounded-sm text-sm font-medium hover:bg-forest-700">
              Publicar reseña
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
