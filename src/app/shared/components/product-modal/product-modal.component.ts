import { Component, Input, Output, EventEmitter, OnInit, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Product } from '../../../features/products/models/product.model';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { FallbackImageDirective } from '../../directives/fallback-image.directive';
import { AuthService } from '../../../features/auth/services/auth.service';
import { fileUrl } from '../../utils/api.utils';
import { QuantityAdjustment, QuantitySelectorComponent } from '../quantity-selector/quantity-selector.component';
import { QuantityNoticeService } from '../../services/quantity-notice.service';
import { discountPercentOf, effectivePriceOf, hasDiscount, maxOrderOf, minOrderOf } from '../../utils/product.utils';

@Component({
  selector: 'app-product-modal',
  standalone: true,
  imports: [CommonModule, TranslateModule, FallbackImageDirective, QuantitySelectorComponent],
  templateUrl: './product-modal.component.html',
  styleUrl: './product-modal.component.scss'
})
export class ProductModalComponent implements OnInit, OnChanges {
  @Input() product: Product | null = null;
  @Input() isOpen: boolean = false;
  @Output() closeModal = new EventEmitter<void>();
  @Output() addToCart = new EventEmitter<Product>();
  @Output() addToWishlist = new EventEmitter<Product>();

  selectedImageIndex: number = 0;
  quantity: number = 1;
  productImages: string[] = [];

  // Touch/swipe functionality
  private touchStartX: number = 0;
  private touchStartY: number = 0;
  private touchEndX: number = 0;
  private touchEndY: number = 0;
  private minSwipeDistance: number = 50;

  constructor(
    private auth: AuthService,
    private router: Router,
    private quantityNotice: QuantityNoticeService
  ) { }

  ngOnInit() {
    if (this.product) {
      this.productImages = this.generateProductImages();
    }
  }

  ngOnChanges() {
    if (this.product) {
      this.productImages = this.generateProductImages();
      this.selectedImageIndex = 0;
      // The quantity starts at the product's minimum order (M-39).
      this.quantity = this.minOrder;
    }
  }

  isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  get minOrder(): number {
    return minOrderOf(this.product);
  }

  get maxOrder(): number {
    return maxOrderOf(this.product);
  }

  get price(): number {
    return effectivePriceOf(this.product);
  }

  get hasDiscount(): boolean {
    return hasDiscount(this.product);
  }

  get discountPercent(): number {
    return discountPercentOf(this.product);
  }

  /** Full URL for a stored image path (K8). */
  imageUrl(path: string): string {
    return fileUrl(path);
  }

  generateProductImages(): string[] {
    if (!this.product) return [];
    const url = this.product.image?.imageUrl ?? '';
    // Only one image per product is available from the list API.
    return [url];
  }

  selectImage(index: number) {
    this.selectedImageIndex = index;
  }

  onQuantityChange(quantity: number) {
    this.quantity = quantity;
  }

  onQuantityAdjusted(adjustment: QuantityAdjustment) {
    this.quantityNotice.notify(adjustment, this.product?.name ?? '');
  }

  onAddToCart() {
    if (this.product) {
      this.product.orderedQuantity = Math.max(this.quantity, this.minOrder);
      this.addToCart.emit(this.product);
    }
  }

  onLoginToSeePrices() {
    this.onCloseModal();
    this.router.navigate(['/auth/login'], { queryParams: { returnUrl: this.router.url } });
  }

  onAddToWishlist() {
    if (this.product) {
      this.addToWishlist.emit(this.product);
    }
  }

  onCloseModal() {
    this.closeModal.emit();
  }

  onBackdropClick(event: Event) {
    if (event.target === event.currentTarget) {
      this.onCloseModal();
    }
  }

  // Navigation methods
  nextImage() {
    if (this.selectedImageIndex < this.productImages.length - 1) {
      this.selectedImageIndex++;
    }
  }

  previousImage() {
    if (this.selectedImageIndex > 0) {
      this.selectedImageIndex--;
    }
  }

  // Touch/swipe methods
  onTouchStart(event: TouchEvent) {
    this.touchStartX = event.touches[0].clientX;
    this.touchStartY = event.touches[0].clientY;
  }

  onTouchMove(event: TouchEvent) {
    // Prevent default to avoid scrolling while swiping
    event.preventDefault();
  }

  onTouchEnd(event: TouchEvent) {
    this.touchEndX = event.changedTouches[0].clientX;
    this.touchEndY = event.changedTouches[0].clientY;

    this.handleSwipe();
  }

  private handleSwipe() {
    const deltaX = this.touchEndX - this.touchStartX;
    const deltaY = this.touchEndY - this.touchStartY;

    // Only process horizontal swipes (ignore vertical scrolling)
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > this.minSwipeDistance) {
      if (deltaX > 0) {
        // Swipe right - go to previous image
        this.previousImage();
      } else {
        // Swipe left - go to next image
        this.nextImage();
      }
    }
  }
}
