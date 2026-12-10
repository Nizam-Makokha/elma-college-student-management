
import { inject } from '@angular/core';

import {
  CanActivateFn,
  Router
} from '@angular/router';

import { AuthService } from '../services/auth';

import {
  catchError,
  map,
  of
} from 'rxjs';


export const authGuard: CanActivateFn = (route) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  // Check whether an access token exists.
  if (!authService.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }

  // Ask Django to verify the authenticated user.
  return authService.getCurrentUser().pipe(

    map(user => {

      const currentPath = route.routeConfig?.path;

      const isChangePasswordPage =
        currentPath === 'change-password';

      // Determine the correct dashboard for each role.
      const homePath =
        user.role === 'STUDENT'
          ? '/student-dashboard'
          : '/';

      // Force temporary-password users to change their passwords.
      if (user.must_change_password) {

        if (isChangePasswordPage) {
          return true;
        }

        return router.createUrlTree(['/change-password']);
      }

      // Prevent users who completed password setup
      // from returning to the mandatory password page.
      if (isChangePasswordPage) {
        return router.createUrlTree([homePath]);
      }

      // Read the roles allowed to access this route.
      const allowedRoles = route.data?.['roles'] as
        string[] | undefined;

      // Enforce role-based access.
      if (
        allowedRoles &&
        !allowedRoles.includes(user.role)
      ) {
        return router.createUrlTree([homePath]);
      }

      return true;

    }),

    // Return unauthenticated or invalid sessions to login.
    catchError(() =>
      of(router.createUrlTree(['/login']))
    )

  );

};
