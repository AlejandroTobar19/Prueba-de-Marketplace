import { Link } from "react-router-dom";
import type { Product } from "../types/domain";
import { formatMoney } from "../lib/money";

/**
 * ProductCard — elemento de firma del diseño.
 * -----------------------------------------------------------------------
 * En vez de la card genérica de e-commerce (imagen grande, precio flotante
 * arriba a la derecha), estructuramos la card como una etiqueta de
 * "Supplement Facts": nombre arriba, una barra divisoria gruesa (igual que
 * la barra negra bajo el título en una etiqueta real), y los datos del
 * producto en filas de rótulo/valor. Es el mismo lenguaje visual que
 * cualquier persona que consume suplementos ya reconoce de memoria — hace
 * que el catálogo se sienta específico del dominio, no un template genérico.
 */
export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      to={`/products/${product.id}`}
      className="block bg-white border border-forest-900/15 hover:border-forest-900/40 transition-colors rounded-sm overflow-hidden"
    >
      <div className="aspect-square bg-chalk-200 flex items-center justify-center overflow-hidden">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
        ) : (
          <span className="font-display text-4xl text-forest-900/20 uppercase">{product.brand ?? "Suple"}</span>
        )}
      </div>

      <div className="p-4">
        <p className="text-xs uppercase tracking-wide text-forest-700/70 font-medium">
          {product.store?.name ?? "Vendedor"}
        </p>
        <h3 className="font-display text-xl font-700 uppercase leading-tight mt-0.5">{product.name}</h3>

        <div className="facts-divider mt-2 pt-1.5 text-sm">
          {product.servingSize && (
            <div className="flex justify-between border-b border-forest-950/10 py-1">
              <span className="text-forest-950/60">Porción</span>
              <span className="font-medium">{product.servingSize}</span>
            </div>
          )}
          <div className="flex justify-between py-1">
            <span className="text-forest-950/60">Stock</span>
            <span className="font-medium">{product.stock > 0 ? `${product.stock} unidades` : "Sin stock"}</span>
          </div>
        </div>

        <p className="font-display text-2xl font-800 text-amber-700 mt-2">
          {formatMoney(product.priceCents, product.currency)}
        </p>
      </div>
    </Link>
  );
}
