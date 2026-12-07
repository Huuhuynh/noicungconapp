import { API_URL } from './config';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type Tokens = { accessToken: string; refreshToken: string };

let tokens: Tokens | null = null;
let onUnauthorized = () => {};
let onTokens: (next: Tokens) => void = () => {};

export function setApiTokens(next: Tokens | null) {
  tokens = next;
}

export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

export function setTokensListener(listener: (next: Tokens) => void) {
  onTokens = listener;
}

export function currentTokens() {
  return tokens;
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  retried?: boolean;
};

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.auth) {
    if (!tokens?.accessToken) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Cần đăng nhập.');
    }
    headers.Authorization = `Bearer ${tokens.accessToken}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.status === 401 && options.auth && !options.retried && tokens) {
    const refreshed = await refreshTokens(tokens.refreshToken);
    if (refreshed) {
      return api<T>(path, { ...options, retried: true });
    }
    onUnauthorized();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error?.code ?? 'REQUEST_FAILED',
      payload?.error?.message ?? 'Không gọi được máy chủ.',
    );
  }
  return payload.data as T;
}

async function refreshTokens(refreshToken: string) {
  const response = await fetch(`${API_URL}/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!response.ok) {
    return false;
  }
  const payload = await response.json();
  const next = payload.data?.tokens;
  if (!next?.access_token || !next?.refresh_token) {
    return false;
  }
  tokens = {
    accessToken: next.access_token,
    refreshToken: next.refresh_token,
  };
  onTokens(tokens);
  return true;
}