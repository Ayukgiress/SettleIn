import { apiFetch } from './client';

export interface Profile {
  id: string;
  email: string;
  name: string;
  country: string;
  region: string;
  arrivalDate: string;
}

export function getProfile() {
  return apiFetch<Profile>('/me/profile');
}

export function updateProfile(data: Partial<Profile>) {
  return apiFetch<Profile>('/me/profile', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}