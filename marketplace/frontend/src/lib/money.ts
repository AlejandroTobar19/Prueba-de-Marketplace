// DECISIÓN: una sola función de formateo de dinero en todo el frontend.
// El backend siempre trabaja en centavos (ver comentario en prisma/schema.prisma
// sobre por qué evitamos floats para dinero). La conversión a formato visual
// ($29.99) pasa SIEMPRE por acá — si algún componente hiciera `priceCents / 100`
// a mano, sería un lugar más donde un cambio de moneda o de formato de
// localización se podría olvidar.
export function formatMoney(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(cents / 100);
}
