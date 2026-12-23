import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../features/auth/services/auth.service';

/**
 * Lets the route through only with a valid, unexpired JWT (M-41).
 * Anything else (missing, garbage or expired token) is cleared and the user
 * is sent to the login page with a returnUrl.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    return true;
  }
  auth.clearSession();
  return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });
};

/** Logged-in users don't need the login/register pages. */
export const guestOnlyGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn() ? router.createUrlTree(['/home']) : true;
};
