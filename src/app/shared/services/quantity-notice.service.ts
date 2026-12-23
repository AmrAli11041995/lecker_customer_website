import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { ToastService } from './toast.service';

/**
 * Tells the customer when a quantity was changed to respect the minimum order
 * or the available stock, instead of silently ignoring the edit (L-25 / M-39).
 */
@Injectable({ providedIn: 'root' })
export class QuantityNoticeService {
  constructor(private translate: TranslateService, private toast: ToastService) { }

  notify(result: { adjusted: 'none' | 'min' | 'max'; min: number; max: number } | null | undefined, productName: string): void {
    if (!result || result.adjusted === 'none') {
      return;
    }
    if (result.adjusted === 'min') {
      this.toast.showInfo(this.translate.instant('PRODUCT.MIN_ORDER_ADJUSTED', { min: result.min, name: productName }));
    } else {
      this.toast.showInfo(this.translate.instant('PRODUCT.MAX_ORDER_ADJUSTED', { max: result.max, name: productName }));
    }
  }
}
