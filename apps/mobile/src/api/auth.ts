import { apiFetch } from './client';

export interface AuthResponse {
  token: string;
  refreshToken: string;
  user: { id: string; email: string; name: string };
}

export function login(email: string, password: string) {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function register(email: string, password: string, name: string) {
  return apiFetch<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
}

export function revokeToken() {
  return apiFetch<void>('/auth/logout', { method: 'POST' });
}
