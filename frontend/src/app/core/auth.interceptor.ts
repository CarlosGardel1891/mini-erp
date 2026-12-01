import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/** Adds the JWT to API calls and turns API errors into a snackbar message. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const snackBar = inject(MatSnackBar);
  const token = auth.token;
  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !req.url.endsWith('/auth/login')) {
        auth.logout();
      } else {
        snackBar.open(errorMessage(err), 'Cerrar', { duration: 6000 });
      }
      return throwError(() => err);
    })
  );
};

function errorMessage(err: HttpErrorResponse): string {
  if (err.status === 0) return 'No se pudo conectar con el servidor.';
  if (err.status === 403) return 'No tenés permisos para esta acción.';
  const body = err.error;
  if (body?.errors) {
    // ASP.NET validation problem details
    return Object.values(body.errors as Record<string, string[]>).flat().join(' ');
  }
  return body?.title ?? 'Ocurrió un error inesperado.';
}
