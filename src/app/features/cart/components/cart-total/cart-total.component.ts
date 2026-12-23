import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-cart-total',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  templateUrl: './cart-total.component.html',
  styleUrl: './cart-total.component.scss'
})
export class CartTotalComponent {
  @Input() subtotal: number = 0;
  @Input() shipping: number = 0;
  @Input() total: number = 0;
  /** Checkout is only offered for a non-empty cart (L-25). */
  @Input() canCheckout: boolean = true;
  @Output() proceedToCheckout = new EventEmitter<void>();

  onProceedToCheckout(): void {
    if (this.canCheckout) {
      this.proceedToCheckout.emit();
    }
  }
}
