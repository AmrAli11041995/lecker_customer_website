import { Routes } from '@angular/router';
import { authGuard, guestOnlyGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'auth',
    pathMatch: 'full'   // default route
  },
  {
    path: 'home',
    loadChildren: () =>
      import('./features/home/home.module').then(m => m.HomeModule)
  },
  {
    // Shop. Products are viewed in the product modal; there is no separate detail page.
    path: 'products',
    loadChildren: () =>
      import('./features/shop/shop.module').then(m => m.ShopModule)
  },
  {
    path: 'cart',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/cart/cart.module').then(m => m.CartModule)
  },
  {
    path: 'checkout',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/checkout/checkout.module').then(m => m.CheckoutModule)
  },
  {
    path: 'auth',
    canActivate: [guestOnlyGuard],
    loadChildren: () =>
      import('./features/auth/auth.module').then(m => m.AuthModule)
  },
  {
    path: 'wishlist',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/wishlist/wishlist.module').then(m => m.WishlistModule)
  },
  {
    path: 'contact',
    loadChildren: () =>
      import('./features/contact/contact.module').then(m => m.ContactModule)
  },
  {
    path: '**', // unknown route
    redirectTo: 'home'
  }
];
