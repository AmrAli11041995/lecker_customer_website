import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { CartService } from '../../../features/cart/services/cart.service';
import { Cart } from '../../../features/cart/models/cart.model';
import { WishlistService } from '../../../shared/services/wishlist.service';
import { TranslateModule } from '@ngx-translate/core';
import { TranslationService } from '../../../shared/services/translation-helper.service';
import { AuthService } from '../../../features/auth/services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements OnInit, OnDestroy {
  cart: Cart = {
    items: [],
    subtotal: 0,
    shipping: 0,
    total: 0,
    itemCount: 0
  };
  wishlistCount = 0;
  isMobileMenuOpen = false;
  isShopDropdownOpen = false;
  isLanguageDropdownOpen = false;
  selectedLanguage;

  // selectedLanguage = 'DE';

  private destroy$ = new Subject<void>();

  constructor(
    private cartService: CartService,
    private router: Router,
    private wishlist: WishlistService,
    private translate: TranslationService,
    private auth: AuthService
  ) {
    this.selectedLanguage = this.translate.getCurrentLanguage();
  }

  ngOnInit() {

    this.cartService.cart$
      .pipe(takeUntil(this.destroy$))
      .subscribe(cart => {

        this.cart = cart;
      });

    this.wishlist.items$
      .pipe(takeUntil(this.destroy$))
      .subscribe(items => {

        this.wishlistCount = items.length;
      });

    // Close dropdowns when clicking outside
    document.addEventListener('click', this.outsideClickListener);
  }

  private outsideClickListener = (event: MouseEvent) => {
    const target = event.target as HTMLElement;
    if (!target.closest('.nav-dropdown') && !target.closest('.language-selector')) {
      this.isShopDropdownOpen = false;
      this.isLanguageDropdownOpen = false;
    }
  };

  /** Valid, unexpired JWT only (M-41). */
  isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  /** Guests: go to the login page. Nothing is cleared (M-40). */
  signIn() {
    this.closeMobileMenu();
    this.router.navigate(['/auth/login']);
  }

  /** Logged-in customers: end the session and clear this customer's cart and wishlist. */
  signOut() {
    this.cartService.clearCart();
    this.wishlist.clear();
    this.auth.clearSession();
    this.router.navigate(['/auth/login']);
  }

  ngOnDestroy() {
    document.removeEventListener('click', this.outsideClickListener);
    this.destroy$.next();
    this.destroy$.complete();
  }

  onWishlistClick() {
    this.router.navigate(['/wishlist']);
  }

  onCartClick() {
    this.router.navigate(['/cart']);
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  closeMobileMenu() {
    this.isMobileMenuOpen = false;
  }

  // Shop dropdown methods
  toggleShopDropdown(event: Event) {
    event.preventDefault();
    this.isShopDropdownOpen = !this.isShopDropdownOpen;
    this.isLanguageDropdownOpen = false; // Close other dropdowns
  }

  closeShopDropdown() {
    this.isShopDropdownOpen = false;
    this.closeMobileMenu();
  }

  // Language dropdown methods
  toggleLanguageDropdown(event: Event) {
    event.preventDefault();
    this.isLanguageDropdownOpen = !this.isLanguageDropdownOpen;
    this.isShopDropdownOpen = false; // Close other dropdowns
  }

  selectLanguage(language: string) {
    this.isLanguageDropdownOpen = false;
    // switchLanguage() toggles, so only call it when a different language was picked.
    if (language.toLowerCase() !== (this.selectedLanguage || '').toLowerCase()) {
      this.translate.switchLanguage();
      this.selectedLanguage = this.translate.getCurrentLanguage();
    }
  }

}
