import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { OrderSummary, PaymentMethod } from '../../models/checkout.model';
import { FallbackImageDirective } from '../../../../shared/directives/fallback-image.directive';

@Component({
  selector: 'app-order-summary',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, FallbackImageDirective],
  templateUrl: './order-summary.component.html',
  styleUrl: './order-summary.component.scss'
})
export class OrderSummaryComponent {
  @Input() orderSummary!: OrderSummary;
  @Input() selectedPaymentMethod: string = 'cash';
  @Input() appliedCopoun: boolean = false;
  /** Disables "Place order" while the request runs (no double orders). */
  @Input() isPlacingOrder: boolean = false;
  @Output() paymentMethodChange = new EventEmitter<string>();
  @Output() placeOrder = new EventEmitter<void>();
  @Output() couponApplied = new EventEmitter<string>();
  @Output() clearCoupon = new EventEmitter<string>();

  paymentMethods: PaymentMethod[] = [
    { type: 'cash', label: 'Cash on Delivery' },
  ];

  couponCode: string = '';

  onPaymentMethodChange(method: string): void {
    this.selectedPaymentMethod = method;
    this.paymentMethodChange.emit(method);
  }

  onPlaceOrder(): void {
    if (!this.isPlacingOrder) {
      this.placeOrder.emit();
    }
  }

  onApplyCoupon(): void {
    if (this.couponCode.trim()) {
      this.couponApplied.emit(this.couponCode.trim());
    }
  }

  onCLearCopoun() {
    this.couponCode = '';
    this.clearCoupon.emit(this.couponCode);
  }
}
