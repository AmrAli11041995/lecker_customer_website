import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Cart, CartItem } from '../models/cart.model';
import { environment } from '../../../../environments/environment.development';
import { ApiResponse } from '../../../shared/models/apiResponse.model';
import { Copoun } from '../models/copoun.model';
import { HttpClient } from '@angular/common/http';
import { fileUrl } from '../../../shared/utils/api.utils';
import {
  clampQuantity,
  effectivePriceOf,
  maxOrderOf,
  MAX_ORDER_QUANTITY,
  minOrderOf
} from '../../../shared/utils/product.utils';

/** What happened when a quantity was requested, so the UI can explain it (L-25 / M-39). */
export interface QuantityResult {
  quantity: number;
  adjusted: 'none' | 'min' | 'max';
  min: number;
  max: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly copounServiceUrl: string = `${environment.apiBaseUrlGateWay}/Order/Copoun`;
  private readonly STORAGE_KEY = 'cart_items_v1';
  private cartSubject = new BehaviorSubject<Cart>(this.getInitialCart());
  public cart$ = this.cartSubject.asObservable();

  constructor(private http: HttpClient) { }

  private emptyCart(): Cart {
    return { items: [], subtotal: 0, shipping: 0, total: 0, itemCount: 0 };
  }

  private getInitialCart(): Cart {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const cart: Cart = JSON.parse(raw);
        cart.items = (cart.items || []).map(item => this.normaliseItem(item));
        this.calculateTotals(cart);
        return cart;
      }
    } catch {
      return this.emptyCart();
    }
    return this.emptyCart();
  }

  /** Items stored by older versions have no minimum/maximum: default them and fix the quantity. */
  private normaliseItem(item: CartItem): CartItem {
    const min = minOrderOf(item);
    const max = item.maxQuantity && item.maxQuantity > 0 ? item.maxQuantity : MAX_ORDER_QUANTITY;
    const quantity = clampQuantity(item.quantity, min, max);
    return { ...item, minimumOrder: min, maxQuantity: max, quantity, subtotal: item.price * quantity };
  }

  getCart(): Cart {
    return this.cartSubject.value;
  }

  /**
   * Add a product. The quantity defaults to the product's minimum order and is
   * kept between the minimum order and the available stock.
   */
  addItem(product: any, quantity?: number): QuantityResult {
    const cart = this.getCart();
    const min = minOrderOf(product);
    const max = maxOrderOf(product);
    const requested = quantity && quantity > 0 ? quantity : min;
    const existingItem = cart.items.find(item => item.productId === product.id);

    let result: QuantityResult;
    if (existingItem) {
      const wanted = existingItem.quantity + requested;
      result = this.toResult(wanted, min, max);
      existingItem.minimumOrder = min;
      existingItem.maxQuantity = max;
      existingItem.price = effectivePriceOf(product);
      existingItem.basePrice = Number(product.price) || existingItem.price;
      existingItem.quantity = result.quantity;
      existingItem.subtotal = existingItem.price * existingItem.quantity;
    } else {
      result = this.toResult(requested, min, max);
      const price = effectivePriceOf(product);
      const newItem: CartItem = {
        id: Date.now(), // Simple ID generation
        productId: product.id,
        name: product.name,
        image: product.image?.imageUrl ? fileUrl(product.image.imageUrl) : 'assets/img/cookies.png',
        price,
        basePrice: Number(product.price) || price,
        minimumOrder: min,
        maxQuantity: max,
        quantity: result.quantity,
        subtotal: price * result.quantity
      };
      cart.items.push(newItem);
    }

    this.commit(cart);
    return result;
  }

  /** Set a line quantity; it is kept between the item's minimum order and maximum. */
  updateQuantity(itemId: number, quantity: number): QuantityResult | null {
    const cart = this.getCart();
    const item = cart.items.find(item => item.id === itemId);
    if (!item) {
      return null;
    }
    const min = minOrderOf(item);
    const max = item.maxQuantity && item.maxQuantity > 0 ? item.maxQuantity : MAX_ORDER_QUANTITY;
    const result = this.toResult(quantity, min, max);
    item.quantity = result.quantity;
    item.subtotal = item.price * item.quantity;
    this.commit(cart);
    return result;
  }

  removeItem(itemId: number): void {
    const cart = this.getCart();
    cart.items = cart.items.filter(item => item.id !== itemId);
    this.commit(cart);
  }

  /** Lines whose quantity is below the product's minimum order (should not happen, but checked before checkout). */
  getMinimumOrderViolations(): CartItem[] {
    return this.getCart().items.filter(item => item.quantity < minOrderOf(item));
  }

  applayCoupon(param: any): Observable<ApiResponse<Copoun>> {
    return this.http.get<ApiResponse<Copoun>>(`${this.copounServiceUrl}/Validate`, { params: param });
  }

  calculateTotals(cart: Cart): void {
    cart.subtotal = cart.items.reduce((sum, item) => sum + item.subtotal, 0);
    // The shop does not calculate shipping; it is not added to the total here (see SHIPPING_NOTE).
    cart.shipping = 0;
    cart.total = cart.subtotal + cart.shipping;
    cart.itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  clearCart(): void {
    const empty = this.emptyCart();
    this.persist(empty);
    this.cartSubject.next(empty);
  }

  private toResult(wanted: number, min: number, max: number): QuantityResult {
    const quantity = clampQuantity(wanted, min, max);
    const n = Math.floor(Number(wanted));
    const adjusted: QuantityResult['adjusted'] =
      !Number.isFinite(n) || n < min ? 'min' : n > Math.max(max, min) ? 'max' : 'none';
    return { quantity, adjusted, min, max };
  }

  private commit(cart: Cart): void {
    this.calculateTotals(cart);
    this.persist(cart);
    this.cartSubject.next(cart);
  }

  private persist(cart: Cart): void {
    try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(cart)); } catch { }
  }
}
