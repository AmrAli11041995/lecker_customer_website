import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAX_ORDER_QUANTITY } from '../../utils/product.utils';

export interface QuantityAdjustment {
  adjusted: 'min' | 'max';
  min: number;
  max: number;
}

@Component({
  selector: 'app-quantity-selector',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './quantity-selector.component.html',
  styleUrl: './quantity-selector.component.scss'
})
export class QuantitySelectorComponent {
  @Input() quantity: number = 1;
  /** Minimum order of the product (never below 1). */
  @Input() min: number = 1;
  /** Available stock when known; no artificial 99 cap (M-39). */
  @Input() max: number = MAX_ORDER_QUANTITY;
  @Output() quantityChange = new EventEmitter<number>();
  /** Emitted when the typed value had to be changed to respect min/max (L-25). */
  @Output() adjusted = new EventEmitter<QuantityAdjustment>();

  get effectiveMin(): number {
    return Math.max(1, Math.floor(this.min || 1));
  }

  get effectiveMax(): number {
    return Math.max(this.effectiveMin, Math.floor(this.max || MAX_ORDER_QUANTITY));
  }

  onDecrease(): void {
    if (this.quantity > this.effectiveMin) {
      this.quantity--;
      this.quantityChange.emit(this.quantity);
    }
  }

  onIncrease(): void {
    if (this.quantity < this.effectiveMax) {
      this.quantity++;
      this.quantityChange.emit(this.quantity);
    }
  }

  onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const value = parseInt(target.value, 10);
    const min = this.effectiveMin;
    const max = this.effectiveMax;

    let next = value;
    let adjustedTo: 'min' | 'max' | null = null;
    if (isNaN(value) || value < min) {
      next = min;
      adjustedTo = 'min';
    } else if (value > max) {
      next = max;
      adjustedTo = 'max';
    }

    target.value = next.toString();
    if (adjustedTo) {
      this.adjusted.emit({ adjusted: adjustedTo, min, max });
    }
    if (next !== this.quantity) {
      this.quantity = next;
      this.quantityChange.emit(this.quantity);
    }
  }
}
