import { environment } from '../../../environments/environment.development';

/**
 * All validation / business messages the API returned in a `status:false` body (K7).
 */
export function apiErrors(res: any): string[] {
  const errors = res?.errors;
  if (Array.isArray(errors)) {
    return errors.filter((e: any) => typeof e === 'string' && e.trim().length > 0);
  }
  return [];
}

/**
 * The message to show for a failed API result (K7): `errors[0]` if present,
 * otherwise `message`, otherwise the given fallback.
 */
export function apiErrorMessage(res: any, fallback: string): string {
  const errors = apiErrors(res);
  if (errors.length) {
    return errors[0];
  }
  const message = typeof res?.message === 'string' ? res.message.trim() : '';
  return message || fallback;
}

/**
 * Same as apiErrorMessage, but for an HttpErrorResponse (body is in `error.error`).
 */
export function httpErrorMessage(error: any): string | null {
  const body = error?.error;
  if (body && typeof body === 'object') {
    const msg = apiErrorMessage(body, '');
    return msg || null;
  }
  return null;
}

/**
 * Join a base URL and a path with exactly one slash between them (K8).
 * Absolute http(s) URLs (and data/blob URLs) are returned as they are.
 */
export function joinUrl(base: string | null | undefined, path: string | null | undefined): string {
  if (!path) {
    return '';
  }
  const p = path.trim();
  if (/^(https?:)?\/\//i.test(p) || /^(data|blob):/i.test(p)) {
    return p;
  }
  const b = (base ?? '').trim();
  if (!b) {
    return p;
  }
  return b.replace(/\/+$/, '') + '/' + p.replace(/^\/+/, '');
}

/** Build a full file URL from a stored (relative) path, using environment.fileBaseURL. */
export function fileUrl(path: string | null | undefined): string {
  return joinUrl(environment.fileBaseURL, path);
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Normalise the Site/List `data` (K4). Accepts the new paged object
 * `{items,totalCount,currentPage,pageSize,totalPages}` and the old bare array.
 */
export function toPagedResult<T>(data: any, requestedPage: number, requestedPageSize: number): PagedResult<T> {
  if (Array.isArray(data)) {
    // Old contract: no total count. If the page is full, assume there may be a next page.
    const items = data as T[];
    const hasMore = items.length >= requestedPageSize;
    const totalPages = hasMore ? requestedPage + 1 : requestedPage;
    return {
      items,
      totalCount: (requestedPage - 1) * requestedPageSize + items.length,
      currentPage: requestedPage,
      pageSize: requestedPageSize,
      totalPages: Math.max(totalPages, 1)
    };
  }
  const items: T[] = Array.isArray(data?.items) ? data.items : [];
  const pageSize = Number(data?.pageSize) > 0 ? Number(data.pageSize) : requestedPageSize;
  const totalCount = Number(data?.totalCount) >= 0 ? Number(data.totalCount) : items.length;
  const totalPages = Number(data?.totalPages) > 0
    ? Number(data.totalPages)
    : Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Number(data?.currentPage) > 0 ? Number(data.currentPage) : requestedPage;
  return { items, totalCount, currentPage, pageSize, totalPages };
}
