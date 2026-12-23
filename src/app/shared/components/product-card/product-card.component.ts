import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Product } from '../../../features/products/models/product.model';
import { WishlistService } from '../../services/wishlist.service';
import { ToastService } from '../../services/toast.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FallbackImageDirective } from '../../directives/fallback-image.directive';
import { AuthService } from '../../../features/auth/services/auth.service';
import { fileUrl } from '../../utils/api.utils';
import { effectivePriceOf, hasDiscount, minOrderOf } from '../../utils/product.utils';

/**
 * Guest flow (M-40): guests can browse products but do not see prices and cannot
 * order; they get a "log in to see prices" call to action instead.
 */
@Component({
  selector: 'app-product-card',
  imports: [CommonModule, TranslateModule, FallbackImageDirective],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.scss'
})
export class ProductCardComponent {
  @Input() product!: Product;

  @Output() addToCart = new EventEmitter<Product>();
  @Output() addToWishlist = new EventEmitter<Product>();
  @Output() viewProduct = new EventEmitter<Product>();

  constructor(
    private wishlist: WishlistService,
    private toast: ToastService,
    private translate: TranslateService,
    private auth: AuthService,
    private router: Router
  ) {}

  isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  get imageSrc(): string {
    return fileUrl(this.product?.image?.imageUrl);
  }

  get price(): number {
    return effectivePriceOf(this.product);
  }

  get hasDiscount(): boolean {
    return hasDiscount(this.product);
  }

  get minOrder(): number {
    return minOrderOf(this.product);
  }

  onAddToCart(event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.addToCart.emit(this.product);
  }

  onLoginToSeePrices(event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.router.navigate(['/auth/login'], { queryParams: { returnUrl: this.router.url } });
  }

  onAddToWishlist(event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    const wasInWishlist = this.wishlist.isInWishlist(this.product.id);
    this.wishlist.toggle(this.product);

    if (wasInWishlist) {
      this.toast.showInfo(this.translate.instant('PRODUCT.WISHLIST.REMOVED', { name: this.product.name }));
    } else {
      this.toast.showSuccess(this.translate.instant('PRODUCT.WISHLIST.ADDED', { name: this.product.name }));
    }

    this.addToWishlist.emit(this.product);
  }

  onViewProduct(event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.viewProduct.emit(this.product);
  }

  getStars(rating: number): number[] {
    return Array(5).fill(0).map((_, i) => i < rating ? 1 : 0);
  }

  isInWishlist(): boolean {
    return this.wishlist.isInWishlist(this.product.id);
  }
}
