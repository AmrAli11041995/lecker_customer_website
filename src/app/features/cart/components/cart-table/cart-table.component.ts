import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { CartItem } from '../../models/cart.model';
import { QuantityAdjustment, QuantitySelectorComponent } from '../../../../shared/components/quantity-selector/quantity-selector.component';
import { FallbackImageDirective } from '../../../../shared/directives/fallback-image.directive';
import { MAX_ORDER_QUANTITY, minOrderOf } from '../../../../shared/utils/product.utils';

@Component({
  selector: 'app-cart-table',
  standalone: true,
  imports: [CommonModule, QuantitySelectorComponent, TranslateModule, FallbackImageDirective],
  templateUrl: './cart-table.component.html',
  styleUrl: './cart-table.component.scss'
})
export class CartTableComponent {
  @Input() cartItems: CartItem[] = [];
  @Output() quantityChange = new EventEmitter<{ itemId: number, quantity: number }>();
  @Output() quantityAdjusted = new EventEmitter<{ item: CartItem, adjustment: QuantityAdjustment }>();
  @Output() removeItem = new EventEmitter<number>();
  @Output() returnToShop = new EventEmitter<void>();
  @Output() updateCart = new EventEmitter<void>();

  minOf(item: CartItem): number {
    return minOrderOf(item);
  }

  maxOf(item: CartItem): number {
    return item.maxQuantity && item.maxQuantity > 0 ? item.maxQuantity : MAX_ORDER_QUANTITY;
  }

  hasDiscount(item: CartItem): boolean {
    return !!item.basePrice && item.basePrice > item.price;
  }

  onQuantityChange(itemId: number, quantity: number): void {
    this.quantityChange.emit({ itemId, quantity });
  }

  onQuantityAdjusted(item: CartItem, adjustment: QuantityAdjustment): void {
    this.quantityAdjusted.emit({ item, adjustment });
  }

  onRemoveItem(itemId: number): void {
    this.removeItem.emit(itemId);
  }

  onReturnToShop(): void {
    this.returnToShop.emit();
  }

  onUpdateCart(): void {
    this.updateCart.emit();
  }
}
