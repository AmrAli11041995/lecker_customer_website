import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, timeout } from 'rxjs/operators';
import { throwError, TimeoutError } from 'rxjs';
import { TranslateService } from '@ngx-translate/core';
import { ToastService } from '../../shared/services/toast.service';
import { httpErrorMessage } from '../../shared/utils/api.utils';

/** No request may keep the spinner up forever (L-30). */
const REQUEST_TIMEOUT_MS = 60000;

/**
 * Single place that shows a toast for HTTP-level failures (non-2xx, network, timeout).
 * Components handle `status:false` bodies themselves and do not toast again for
 * HTTP errors (M-33 / K7).
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const translate = inject(TranslateService);

  // Translation files themselves: never toast for them.
  if (req.url.includes('/assets/')) {
    return next(req);
  }

  const t = (key: string, fallback: string) => {
    const value = translate.instant(key);
    return value && value !== key ? value : fallback;
  };

  return next(req).pipe(
    timeout(REQUEST_TIMEOUT_MS),
    catchError((error) => {
      if (error instanceof TimeoutError) {
        toast.showError(t('ERRORS.TIMEOUT', 'The server took too long to answer. Please try again.'));
        return throwError(() => error);
      }

      const status = error?.status;
      // K7: when the API gave a reason, show it.
      const apiMessage = httpErrorMessage(error);
      let message: string;

      if (apiMessage && status > 0 && status < 500) {
        message = apiMessage;
      } else if (status >= 500) {
        message = t('ERRORS.SERVER', 'Server error. Please try again later.');
      } else if (status === 0) {
        message = t('ERRORS.NETWORK', 'Network error. Check your connection.');
      } else if (status === 404) {
        message = t('ERRORS.NOT_FOUND', 'Requested resource not found.');
      } else if (status === 401) {
        message = t('ERRORS.UNAUTHORIZED', 'Your session has expired. Please log in again.');
      } else if (status === 403) {
        message = t('ERRORS.FORBIDDEN', 'You are not allowed to do this.');
      } else if (status === 400) {
        message = t('ERRORS.BAD_REQUEST', 'Bad request. Please check your input.');
      } else {
        message = t('ERRORS.UNEXPECTED', 'An unexpected error occurred.');
      }

      toast.showError(message);
      return throwError(() => error);
    })
  );
};
