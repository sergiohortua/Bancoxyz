/**
 * Cliente HTTP mínimo para la API BancoXYZ (fetch + JSON + Bearer).
 */

export type BankApiError = Error & {
  name: 'BankApiError';
  status: number;
  body: unknown;
};

export const createBankApiError = (
  message: string,
  status: number,
  body: unknown,
): BankApiError => {
  const error = new Error(message);
  error.name = 'BankApiError';
  const typed = error as BankApiError;
  typed.status = status;
  typed.body = body;
  return typed;
};

export const isBankApiError = (value: unknown): value is BankApiError =>
  value instanceof Error &&
  value.name === 'BankApiError' &&
  typeof (value as BankApiError).status === 'number' &&
  'body' in (value as BankApiError);

export type BankRequestOptions = Omit<RequestInit, 'body' | 'headers' | 'method'> & {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Si se define, se envía `Content-Type: application/json`. */
  jsonBody?: unknown;
  headers?: Record<string, string>;
  /**
   * Si es `false` (p. ej. login), no se envía `Authorization`.
   * @default true
   */
  withAuth?: boolean;
  /**
   * Token del login. Si `withAuth` es true y aquí es `undefined`, se usa
   * `EXPO_PUBLIC_BANCO_DEV_BEARER_TOKEN` o `fake-jwt-token` (nota del enunciado).
   */
  bearerToken?: string | null;
};

const resolveBearerToken = (explicit: string | null | undefined): string => {
  if (typeof explicit === 'string' && explicit.length > 0) {
    return explicit;
  }
  const fromEnv = process.env.EXPO_PUBLIC_BANCO_DEV_BEARER_TOKEN;
  if (typeof fromEnv === 'string' && fromEnv.trim().length > 0) {
    return fromEnv;
  }
  return 'fake-jwt-token';
};

const parseResponseBody = (text: string): unknown => {
  if (text.length === 0) {
    return undefined;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
};

const messageFromErrorBody = (data: unknown, fallback: string): string => {
  if (
    typeof data === 'object' &&
    data !== null &&
    'message' in data &&
    typeof (data as { message: unknown }).message === 'string'
  ) {
    return (data as { message: string }).message;
  }
  return fallback;
};

export const bankRequest = async <T>(url: string, options: BankRequestOptions = {}): Promise<T> => {
  const {
    jsonBody,
    withAuth = true,
    bearerToken,
    headers: extraHeaders,
    method: methodOverride,
    ...rest
  } = options;

  const method = methodOverride ?? (jsonBody !== undefined ? 'POST' : 'GET');

  const headers = new Headers();
  headers.set('Accept', 'application/json');
  if (jsonBody !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (extraHeaders) {
    Object.entries(extraHeaders).forEach(([key, value]) => {
      headers.set(key, value);
    });
  }
  if (withAuth) {
    headers.set('Authorization', `Bearer ${resolveBearerToken(bearerToken)}`);
  }

  const res = await fetch(url, {
    ...rest,
    method,
    headers,
    body: jsonBody !== undefined ? JSON.stringify(jsonBody) : undefined,
  });

  const text = await res.text();
  const data = parseResponseBody(text);

  if (!res.ok) {
    const msg = messageFromErrorBody(data, res.statusText || 'Request failed');
    throw createBankApiError(msg, res.status, data);
  }

  return data as T;
};
