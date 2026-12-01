import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';

/** Requires a logged-in user; optionally restricts by role via route data `roles`. */
export const authGuard: CanActivateFn = route => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn()) return router.createUrlTree(['/login']);
  const roles = (route.data?.['roles'] ?? []) as Role[];
  return auth.hasRole(...roles) ? true : router.createUrlTree(['/']);
};
