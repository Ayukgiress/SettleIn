import { secureStorage, TOKEN_KEY, REFRESH_KEY } from '../lib/storage';
import { DEMO_MODE, demoApiFetch } from '../lib/demo';

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

// Single shared refresh promise — parallel 401s reuse the same refresh call.
let refreshPromise: Promise<string> | null = null;

async function doRefresh(): Promise<string> {
  const refreshToken = await secureStorage.getItem(REFRESH_KEY);
  if (!refreshToken) throw new Error('No refresh token');

  const res = await fetch(`${BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.ok) throw new Error('Refresh failed');

  const data = (await res.json()) as { accessToken: string; refreshToken: string };
  await secureStorage.setItem(TOKEN_KEY, data.accessToken);
  await secureStorage.setItem(REFRESH_KEY, data.refreshToken);
  return data.accessToken;
}

async function getValidToken(): Promise<string | null> {
  return secureStorage.getItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  if (DEMO_MODE) return demoApiFetch<T>(path, options);

  const token = await getValidToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (res.status === 401 && retry) {
    // Deduplicate: if a refresh is already in flight, wait for it.
    if (!refreshPromise) {
      refreshPromise = doRefresh().finally(() => {
        refreshPromise = null;
      });
    }

    try {
      await refreshPromise;
    } catch {
      // Refresh failed — clear auth and surface the 401.
      const { useAuthStore } = await import('../store/auth.store');
      await useAuthStore.getState().clearAuth();
      throw new ApiError(401, 'Session expired');
    }

    return apiFetch<T>(path, options, false);
  }

  if (!res.ok) {
    let detail = '';
    try {
      const payload = (await res.json()) as { message?: string | string[]; code?: string };
      const message = Array.isArray(payload.message) ? payload.message.join('; ') : payload.message;
      detail = [payload.code, message].filter(Boolean).join(': ');
    } catch {
      // Some API/proxy errors do not include a JSON response body.
    }
    throw new ApiError(res.status, detail || `API error ${res.status}`);
  }

  // 204 No Content
  if (res.status === 204) return undefined as unknown as T;

  return res.json() as Promise<T>;
}
