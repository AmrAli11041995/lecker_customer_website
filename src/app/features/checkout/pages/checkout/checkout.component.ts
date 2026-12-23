import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { BillingFormComponent } from '../../components/billing-form/billing-form.component';
import { OrderSummaryComponent } from '../../components/order-summary/order-summary.component';
import { CartService } from '../../../cart/services/cart.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { BillingInfo, OrderSummary, CheckoutData, OrderItem } from '../../models/checkout.model';
import { CheckoutService, OrderCreatedResult } from '../../services/checkout.service';
import { ApiResponse } from '../../../../shared/models/apiResponse.model';
import { Copoun } from '../../../cart/models/copoun.model';
import { ProductService } from '../../../products/services/product.service';
import { apiErrorMessage, apiErrors } from '../../../../shared/utils/api.utils';
import { minOrderOf } from '../../../../shared/utils/product.utils';
import { CUSTOMER_ID_STORAGE_KEY } from '../../../auth/services/auth.service';

/** Coupon discount types from the API. */
const DISCOUNT_PERCENTAGE = 1;
const DISCOUNT_FIXED = 2;

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, BillingFormComponent, OrderSummaryComponent],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss'
})
export class CheckoutComponent implements OnInit {
  @ViewChild(BillingFormComponent) billingForm?: BillingFormComponent;

  billingInfo: BillingInfo = {
    firstName: '',
    lastName: '',
    companyName: '',
    streetAddress: '',
    country: '',
    city: '',
    email: '',
    phone: '',
    shipToDifferentAddress: false,
    orderNotes: ''
  };

  selectedPaymentMethod: string = 'cash';
  orderSummary!: OrderSummary;
  appliedCopounToggle: boolean = false;
  private appliedCoupon?: Copoun;

  /** Reasons the API (or the pre-check) gave for refusing the order (H-26). */
  orderErrors: string[] = [];
  isPlacingOrder = false;
  /** Set after the order was saved: the confirmation is shown instead of the form (M-18). */
  placedOrder: { orderNumber: string | null; id: string | null } | null = null;

  constructor(
    private cartService: CartService,
    private productService: ProductService,
    private checkoutService: CheckoutService,
    private toastService: ToastService,
    private router: Router,
    private translate: TranslateService,
  ) { }

  ngOnInit(): void {
    if (this.cartService.getCart().items.length === 0) {
      this.toastService.showInfo(this.translate.instant('CHECKOUT.CART_EMPTY'));
      this.router.navigate(['/cart']);
      return;
    }
    this.initializeOrderSummary();
  }

  private initializeOrderSummary(discountDetails?: Copoun): void {
    const cart = this.cartService.getCart();
    this.appliedCoupon = discountDetails;

    const itemsCart: OrderItem[] = cart.items.map(item => ({
      id: item.id,
      productId: item.productId,
      name: item.name,
      image: item.image,
      price: item.price,
      quantity: item.quantity,
      subtotal: item.price * item.quantity,
      discount: 0,
      minimumOrder: minOrderOf(item)
    }));

    this.orderSummary = {
      items: itemsCart,
      copounId: discountDetails?.id,
      subtotal: 0,
      shipping: 0,
      total: 0,
      discount: 0,
    };
    this.recalculateTotals();
    this.appliedCopounToggle = !!discountDetails;

    // A line whose quantity equals a package quantity costs the package price (same rule as the server).
    const ids = itemsCart.map(x => x.productId.toString());
    if (ids.length) {
      this.productService.GetProductsPackageList({ ids }).subscribe(res => {
        const packagesList: any[] = Array.isArray(res?.data) ? res.data : [];
        itemsCart.forEach(item => {
          const foundPackage = packagesList.find(x => x.id === item.productId.toString() && x.packageQuantity === item.quantity);
          if (foundPackage && foundPackage.packagePrice > 0 && foundPackage.packagePrice < item.subtotal) {
            item.subtotal = foundPackage.packagePrice;
          }
        });
        this.recalculateTotals();
      });
    }
  }

  /** Subtotal of the lines, coupon discount once on the order (never more than the subtotal). */
  private recalculateTotals(): void {
    const summary = this.orderSummary;
    summary.subtotal = summary.items.reduce((sum, item) => sum + item.subtotal, 0);
    summary.discount = this.couponDiscount(this.appliedCoupon, summary.subtotal);
    summary.shipping = 0;
    summary.total = Math.max(0, summary.subtotal - summary.discount) + summary.shipping;
  }

  private couponDiscount(coupon: Copoun | undefined, subtotal: number): number {
    if (!coupon || !(coupon.discountValue > 0)) {
      return 0;
    }
    if (coupon.discountType === DISCOUNT_PERCENTAGE) {
      return Math.min(subtotal, Math.round(subtotal * Math.min(coupon.discountValue, 100)) / 100);
    }
    if (coupon.discountType === DISCOUNT_FIXED) {
      return Math.min(subtotal, coupon.discountValue);
    }
    return 0;
  }

  onBillingInfoChange(billingInfo: BillingInfo): void {
    this.billingInfo = billingInfo;
  }

  onPaymentMethodChange(method: string): void {
    this.selectedPaymentMethod = method;
  }

  onCouponApplied(couponCode: string): void {
    const customerId = localStorage.getItem(CUSTOMER_ID_STORAGE_KEY);
    if (!customerId) {
      this.toastService.showError(this.translate.instant('CHECKOUT.COUPON_REGISTERED_ONLY'));
      return;
    }
    this.cartService.applayCoupon({ code: couponCode, customerId }).subscribe({
      next: (res: ApiResponse<Copoun>) => {
        if (res.status === true && res.data) {
          if (res.data.minOrderValue == null || this.orderSummary.subtotal >= res.data.minOrderValue) {
            this.initializeOrderSummary(res.data);
            this.toastService.showSuccess(this.translate.instant('CHECKOUT.COUPON_APPLIED', { code: couponCode }));
          } else {
            this.toastService.showError(this.translate.instant('BILLING.ERROR.MinValue'));
          }
        } else {
          // L-21 / K7: show the API's reason, not just "Validation Failed".
          this.toastService.showError(apiErrorMessage(res, this.translate.instant('CHECKOUT.COUPON_INVALID')));
        }
      }
      // HTTP errors are shown once by the error interceptor.
    });
  }

  onClearCoupon(_copounCode: string): void {
    this.initializeOrderSummary(undefined);
  }

  onPlaceOrder(): void {
    if (this.isPlacingOrder) {
      return;
    }
    this.orderErrors = [];

    if (this.billingForm && !this.billingForm.validate()) {
      this.toastService.showError(this.translate.instant('CHECKOUT.FILL_BILLING'));
      return;
    }
    if (this.billingForm) {
      this.billingInfo = this.billingForm.getValue();
    }

    // Same rule as the server: each line needs at least the product's minimum order (M-39 / H-26).
    const belowMinimum = this.orderSummary.items.filter(item => item.quantity < (item.minimumOrder ?? 1));
    if (belowMinimum.length) {
      this.orderErrors = belowMinimum.map(item =>
        this.translate.instant('CHECKOUT.MIN_ORDER_ERROR', { min: item.minimumOrder, name: item.name }));
      this.toastService.showError(this.orderErrors[0]);
      return;
    }

    const checkoutData: CheckoutData = {
      billingInfo: this.billingInfo,
      paymentMethod: this.selectedPaymentMethod,
      orderSummary: this.orderSummary
    };
    this.processOrder(checkoutData);
  }

  private processOrder(checkoutData: CheckoutData): void {
    // Prices and totals are computed by the server (K9); the values sent here are informational.
    const orderDetails = checkoutData.orderSummary.items.map(item => ({
      productId: item.productId,
      quantity: item.quantity,
      mainPrice: item.price,
      totalPrice: item.subtotal,
    }));
    const orderObj = {
      date: new Date(),
      email: checkoutData.billingInfo.email,
      phoneNumber: checkoutData.billingInfo.phone,
      companyName: checkoutData.billingInfo.companyName,
      firstName: checkoutData.billingInfo.firstName,
      lastName: checkoutData.billingInfo.lastName,
      customerId: checkoutData.billingInfo.customerId || localStorage.getItem(CUSTOMER_ID_STORAGE_KEY) || null,
      PaymentMethod: checkoutData.paymentMethod,
      totalPrice: checkoutData.orderSummary.total,
      discountValue: checkoutData.orderSummary.discount,
      CopounId: checkoutData.orderSummary.copounId,
      orderAddress: {
        country: checkoutData.billingInfo.country,
        city: (checkoutData.billingInfo.city ?? '').trim(),
        street: (checkoutData.billingInfo.streetAddress ?? '').trim()
      },
      orderDetails: [...orderDetails]
    };

    this.isPlacingOrder = true;
    this.checkoutService.addOrder(orderObj).subscribe({
      next: (response) => {
        this.isPlacingOrder = false;
        if (response?.status === true) {
          this.cartService.clearCart();
          this.placedOrder = this.readOrderResult(response.data);
          this.toastService.showSuccess(this.translate.instant('CHECKOUT.ORDER_PLACED'));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          // H-26 / K7: show the API's reasons, e.g. "You can order at least N of product: X" or stock errors.
          this.orderErrors = apiErrors(response);
          this.toastService.showError(apiErrorMessage(response, this.translate.instant('CHECKOUT.ORDER_FAILED')));
        }
      },
      error: (error) => {
        // The interceptor already showed one toast; keep the reasons visible on the page.
        this.isPlacingOrder = false;
        this.orderErrors = apiErrors(error?.error);
      }
    });
  }

  /** K5: data is { id, orderNumber }. Older APIs returned only an id string. */
  private readOrderResult(data: OrderCreatedResult | string | null | undefined): { orderNumber: string | null; id: string | null } {
    const emptyGuid = '00000000-0000-0000-0000-000000000000';
    if (data && typeof data === 'object') {
      return {
        orderNumber: data.orderNumber ? String(data.orderNumber) : null,
        id: data.id && data.id !== emptyGuid ? String(data.id) : null
      };
    }
    if (typeof data === 'string' && data && data !== emptyGuid) {
      return { orderNumber: null, id: data };
    }
    return { orderNumber: null, id: null };
  }

  onContinueShopping(): void {
    this.router.navigate(['/products']);
  }
}
