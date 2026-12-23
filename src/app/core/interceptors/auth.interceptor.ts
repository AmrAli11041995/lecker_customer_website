import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { AuthService } from '../../features/auth/services/auth.service';

/**
 * Gateway routes that need a logged-in customer. Only these get the Bearer token.
 *
 * The public storefront routes (product list, categories, coupon validate, customer
 * register/lookup ...) are "AllowAnonymous" in the gateway, which still checks the
 * route permission when a token IS sent. Sending the customer's token there could
 * turn a working anonymous call into a 403, so the token is attached only where it
 * is required.
 */
const PRIVATE_ROUTE_PREFIXES = [
  '/Gateway/Order/Order/',
  '/Gateway/Order/Customer/GetCustomerByEmail'
];

function isPrivateRoute(url: string): boolean {
  return PRIVATE_ROUTE_PREFIXES.some(prefix => url.includes(prefix));
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isPrivateRoute(req.url)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.getValidToken();
  const request = token && !req.headers.has('Authorization')
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(request).pipe(
    tap({
      error: (error: unknown) => {
        // Expired/revoked session: drop it and ask the customer to log in again.
        if (error instanceof HttpErrorResponse && error.status === 401 && token) {
          auth.clearSession();
          router.navigate(['/auth/login'], { queryParams: { returnUrl: router.url } });
        }
      }
    })
  );
};
