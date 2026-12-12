/**
 * Motor de precios LAZER.
 *
 * Regla de negocio obligatoria: PRECIO DE VENTA = PRECIO MAYORISTA x (1 + incremento/100)
 * El incremento por defecto es 30% SOBRE EL PRECIO MAYORISTA (no es un margen sobre la venta).
 *
 * El precio mayorista NUNCA se expone en la tienda publica.
 */

export const DEFAULT_MARKUP = 30;

export function calcSalePrice(wholesale: number, markupPct: number): number {
  const base = Number.isFinite(wholesale) ? wholesale : 0;
  const pct = Number.isFinite(markupPct) ? markupPct : DEFAULT_MARKUP;
  return Math.round(base * (1 + pct / 100));
}

export type PriceFields = {
  price_wholesale: number;
  markup_pct: number;
  auto_price: number;
  price_calculated: number;
  price_final: number;
  price_manual: number;
};

/**
 * Resuelve los precios de un producto aplicando la regla del 30% o el bloqueo manual.
 * `manualPrice` solo se usa cuando auto_price = 0 (precio bloqueado por el administrador).
 */
export function resolvePrices(
  wholesale: number,
  markupPct: number,
  autoPrice: boolean,
  manualPrice?: number | null
): { price_calculated: number; price_final: number; price_manual: 0 | 1; auto_price: 0 | 1 } {
  const calculated = calcSalePrice(wholesale, markupPct);
  if (autoPrice || manualPrice == null || !Number.isFinite(manualPrice) || manualPrice <= 0) {
    return { price_calculated: calculated, price_final: calculated, price_manual: 0, auto_price: 1 };
  }
  return {
    price_calculated: calculated,
    price_final: Math.round(manualPrice),
    price_manual: 1,
    auto_price: 0,
  };
}

export function formatCop(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatNumber(value: number | null | undefined): string {
  return new Intl.NumberFormat("es-CO").format(Number(value ?? 0));
}

export function discountPercent(price: number, compareAt?: number | null): number {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round((1 - price / compareAt) * 100);
}

/** Descuento efectivo aplicado sobre el subtotal. */
export function applyCoupon(
  subtotal: number,
  coupon: { type: string; value: number; min_total: number } | null
): number {
  if (!coupon) return 0;
  if (subtotal < coupon.min_total) return 0;
  if (coupon.type === "percent") {
    const raw = Math.round((subtotal * coupon.value) / 100);
    return Math.min(raw, subtotal);
  }
  return Math.min(coupon.value, subtotal);
}
