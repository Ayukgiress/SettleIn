import { apiFetch } from './client';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; name: string; language: string };
}

export function login(email: string, password: string) {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function register(email: string, password: string, language: string, name?: string) {
  return apiFetch<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, language, ...(name ? { name } : {}) }),
  });
}

export function revokeToken() {
  return apiFetch<void>('/auth/logout', { method: 'POST' });
}
