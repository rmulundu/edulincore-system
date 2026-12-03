export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  token?: string | null;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  idempotent?: boolean;
  maxRetries?: number;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  rowErrors?: Array<{ rowNumber: number; message: string }>;

  constructor(
    message: string,
    status: number,
    code?: string,
    rowErrors?: Array<{ rowNumber: number; message: string }>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.rowErrors = rowErrors;
  }
}

let tokenRefresher: (() => Promise<string | null>) | null = null;

export function registerTokenRefresher(fn: (() => Promise<string | null>) | null) {
  tokenRefresher = fn;
}

const RETRYABLE_STATUS = new Set([408, 429, 502, 503, 504]);
const REVOCATION_CODES = new Set([
  'SCHOOL_SUSPENDED',
  'SCHOOL_REMOVED',
  'ACCOUNT_REVOKED',
  'PASSWORD_RESET_REQUIRED',
]);

async function executeFetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, { ...init, credentials: 'include', signal: controller.signal });
  } catch (err) {
    if (timedOut) {
      throw new ApiError(
        'The server is taking longer than expected due to heavy traffic. Please retry — your entered marks are still intact.',
        408,
        'REQUEST_TIMEOUT'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function apiRequest<T = unknown>(
  url: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const method = options.method ?? 'GET';
  const isIdempotent = options.idempotent ?? method === 'GET';
  const maxRetries = options.maxRetries ?? (isIdempotent ? 2 : 0);
  const timeoutMs = options.timeoutMs ?? 30000;

  let activeToken = options.token ?? null;
  let refreshedOnce = false;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'EduLinCore',
    };
    if (activeToken) {
      headers.Authorization = `Bearer ${activeToken}`;
    }

    try {
      const response = await executeFetchWithTimeout(
        url,
        {
          method,
          headers,
          body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        },
        timeoutMs,
        options.signal
      );

      // Silently refresh expired Firebase ID token once and retry without kicking the user out
      if (response.status === 401 && !refreshedOnce && tokenRefresher && !options.signal?.aborted) {
        refreshedOnce = true;
        const fresh = await tokenRefresher().catch(() => null);
        if (fresh && fresh !== activeToken) {
          activeToken = fresh;
          attempt--; // do not consume transient retry budget on silent token refresh
          continue;
        }
      }

      const contentType = response.headers.get('content-type') || '';
      let data: Record<string, unknown> = {};
      if (contentType.includes('application/json')) {
        data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      } else {
        const text = await response.text().catch(() => '');
        if (text && !response.ok) {
          data = { error: text.slice(0, 240) };
        }
      }

      if (!response.ok) {
        const code = typeof data.code === 'string' ? data.code : undefined;
        if (response.status === 403 && typeof window !== 'undefined' && code && REVOCATION_CODES.has(code)) {
          window.dispatchEvent(
            new CustomEvent('edulincore:portal-revoked', {
              detail: { code, message: data.error },
            })
          );
        }

        if (isIdempotent && RETRYABLE_STATUS.has(response.status) && attempt < maxRetries && !options.signal?.aborted) {
          const delayMs = 350 * Math.pow(2, attempt) + Math.floor(Math.random() * 150);
          await new Promise((r) => setTimeout(r, delayMs));
          continue;
        }

        const msg =
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : `Request failed (${response.status})`;
        const rowErrors = Array.isArray(data.rowErrors)
          ? (data.rowErrors as Array<{ rowNumber: number; message: string }>)
          : undefined;
        throw new ApiError(msg, response.status, code, rowErrors);
      }

      return data as T;
    } catch (err) {
      if (options.signal?.aborted) {
        throw err;
      }
      if (err instanceof ApiError) {
        if (isIdempotent && RETRYABLE_STATUS.has(err.status) && attempt < maxRetries) {
          const delayMs = 350 * Math.pow(2, attempt) + Math.floor(Math.random() * 150);
          await new Promise((r) => setTimeout(r, delayMs));
          continue;
        }
        throw err;
      }

      // Network drop / connection reset
      if (isIdempotent && attempt < maxRetries) {
        const delayMs = 350 * Math.pow(2, attempt) + Math.floor(Math.random() * 150);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }

      throw new ApiError(
        err instanceof Error ? err.message : 'Network error. Please try again.',
        0,
        'NETWORK_ERROR'
      );
    }
  }

  throw new ApiError('Unable to complete request. Please try again.', 503, 'SERVICE_BUSY');
}
