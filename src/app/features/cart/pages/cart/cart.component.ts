import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { Subject, takeUntil } from 'rxjs';
import { CartService } from '../../services/cart.service';
import { Cart, CartItem } from '../../models/cart.model';
import { CartTableComponent } from '../../components/cart-table/cart-table.component';
import { CartTotalComponent } from '../../components/cart-total/cart-total.component';
import { ProductService } from '../../../products/services/product.service';
import { QuantityNoticeService } from '../../../../shared/services/quantity-notice.service';
import { QuantityAdjustment } from '../../../../shared/components/quantity-selector/quantity-selector.component';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, CartTableComponent, CartTotalComponent, TranslateModule],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss'
})
export class CartComponent implements OnInit, OnDestroy {
  cart: Cart = {
    items: [],
    subtotal: 0,
    shipping: 0,
    total: 0,
    itemCount: 0
  };

  private destroy$ = new Subject<void>();

  constructor(
    private cartService: CartService,
    private productService: ProductService,
    private quantityNotice: QuantityNoticeService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.cartService.cart$
      .pipe(takeUntil(this.destroy$))
      .subscribe(cart => {
        this.cart = cart;
        this.applyPackagePrices(cart);
      });
  }

  /** A line whose quantity equals a package quantity is charged the package price. */
  private applyPackagePrices(cart: Cart): void {
    const ids = cart.items.map(x => x.productId.toString());
    if (!ids.length) {
      return;
    }
    this.productService.GetProductsPackageList({ ids }).subscribe(res => {
      const packagesList: any[] = Array.isArray(res?.data) ? res.data : [];
      cart.items.forEach(item => {
        const foundPackage = packagesList.find(x => x.id === item.productId.toString() && x.packageQuantity === item.quantity);
        if (foundPackage) {
          item.subtotal = foundPackage.packagePrice;
        }
      });
      cart.subtotal = cart.items.reduce((sum, item) => sum + item.subtotal, 0);
      cart.total = cart.subtotal + cart.shipping;
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onQuantityChange(event: { itemId: number, quantity: number }): void {
    const item = this.cart.items.find(i => i.id === event.itemId);
    const result = this.cartService.updateQuantity(event.itemId, event.quantity);
    this.quantityNotice.notify(result, item?.name ?? '');
  }

  onQuantityAdjusted(event: { item: CartItem, adjustment: QuantityAdjustment }): void {
    this.quantityNotice.notify(event.adjustment, event.item.name);
  }

  onRemoveItem(itemId: number): void {
    this.cartService.removeItem(itemId);
  }

  onReturnToShop(): void {
    this.router.navigate(['/products']);
  }

  onProceedToCheckout(): void {
    if (this.cart.items.length) {
      this.router.navigate(['/checkout']);
    }
  }
}
