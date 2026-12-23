export interface CartItem {
  id: number;
  productId: number;
  name: string;
  image: string;
  price: number;
  quantity: number;
  subtotal: number;
  /** Base (list) price before the product discount, for display only. */
  basePrice?: number;
  /** Minimum quantity per order (K3); 1 when the product has none. */
  minimumOrder?: number;
  /** Maximum quantity (available stock when known). */
  maxQuantity?: number;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  itemCount: number;
}

export interface CouponCode {
  code: string;
  discount: number;
  type: 'percentage' | 'fixed';
}
