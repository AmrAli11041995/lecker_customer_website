import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WishlistService } from '../../../../shared/services/wishlist.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ProductCardComponent } from '../../../../shared/components/product-card/product-card.component';
import { CartService } from '../../../cart/services/cart.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { QuantityNoticeService } from '../../../../shared/services/quantity-notice.service';
import { Product } from '../../../products/models/product.model';

@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [CommonModule, ProductCardComponent, TranslateModule],
  templateUrl: './wishlist.component.html',
  styleUrl: './wishlist.component.scss'
})
export class WishlistComponent {
  constructor(
    public wishlist: WishlistService,
    private cartService: CartService,
    private toast: ToastService,
    private translate: TranslateService,
    private quantityNotice: QuantityNoticeService
  ) {}

  onRemove(productId: number) {
    this.wishlist.remove(productId);
  }

  /** Same behaviour as the shop: starts at the minimum order. */
  onAddToCart(product: Product) {
    if (!product.isInStock) {
      this.toast.showError(this.translate.instant('PRODUCT.OUT_OF_STOCK_MESSAGE'));
      return;
    }
    const result = this.cartService.addItem(product);
    this.toast.showSuccess(this.translate.instant('PRODUCT.ADDED_TO_CART', { name: product.name, quantity: result.quantity }));
    if (result.adjusted === 'max') {
      this.quantityNotice.notify(result, product.name);
    }
  }
}
