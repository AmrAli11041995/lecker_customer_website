/**
 * Shared product helpers so the shop, modal, cart and checkout agree on
 * minimum order, maximum quantity and the price that is actually charged.
 */

/** Upper bound for a quantity selector when the stock is unknown. */
export const MAX_ORDER_QUANTITY = 9999;

/** Minimum quantity per order line: MinimumOrder, or 1 when it is null/invalid. */
export function minOrderOf(product: { minimumOrder?: number | null } | null | undefined): number {
  const min = Number(product?.minimumOrder);
  return Number.isFinite(min) && min >= 1 ? Math.floor(min) : 1;
}

/** Maximum quantity: the available stock when the API sends it, otherwise MAX_ORDER_QUANTITY. */
export function maxOrderOf(product: { quantity?: number | null } | null | undefined): number {
  const stock = Number(product?.quantity);
  return Number.isFinite(stock) && stock > 0 ? Math.floor(stock) : MAX_ORDER_QUANTITY;
}

/** True when the product has a real discount (0 < discountPrice < price). */
export function hasDiscount(product: { price?: number | null; discountPrice?: number | null } | null | undefined): boolean {
  const price = Number(product?.price);
  const discount = Number(product?.discountPrice);
  return Number.isFinite(price) && Number.isFinite(discount) && discount > 0 && discount < price;
}

/** The unit price the customer pays: the discount price when there is one, otherwise the base price. */
export function effectivePriceOf(product: { price?: number | null; discountPrice?: number | null } | null | undefined): number {
  if (hasDiscount(product)) {
    return Number(product!.discountPrice);
  }
  const price = Number(product?.price);
  return Number.isFinite(price) ? price : 0;
}

/** Rounded percentage saved, for the "% off" badge. */
export function discountPercentOf(product: { price?: number | null; discountPrice?: number | null } | null | undefined): number {
  if (!hasDiscount(product)) {
    return 0;
  }
  const price = Number(product!.price);
  return Math.round((1 - Number(product!.discountPrice) / price) * 100);
}

/** Clamp a quantity into [min, max]; non-numbers become min. */
export function clampQuantity(value: number, min: number, max: number): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) {
    return min;
  }
  return Math.min(Math.max(n, min), Math.max(max, min));
}

/** Products with an empty name are not shown in the shop (L-31). */
export function hasDisplayName(product: { name?: string | null } | null | undefined): boolean {
  return !!product?.name && product.name.trim().length > 0;
}
