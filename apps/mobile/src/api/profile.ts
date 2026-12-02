import { apiFetch } from './client';
import type { ArrivalStatus, PermitType } from '../store/profile.store';

export interface Profile {
  id: string;
  email: string;
  name: string;
  country: string;
  region: string;
  arrivalDate: string;
  status: ArrivalStatus;
  permitType: PermitType;
  language: 'en' | 'fr';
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

export function deleteAccount() {
  return apiFetch<void>('/me/account', { method: 'DELETE' });
}