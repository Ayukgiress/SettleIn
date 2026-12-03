import { apiFetch } from './client';

export interface Profile {
  id: string;
  email: string;
  language: string;
  destinationRegion: string;
  status: string;
  arrivalDate: string;
  permitType: string;
  jobStartDate?: string;
  originCountry?: string;
  educationLevel?: string;
}

export interface UpdateProfilePayload {
  destinationRegion: string;
  status: string;
  arrivalDate: string;
  permitType: string;
  jobStartDate?: string;
  originCountry?: string;
  educationLevel?: string;
}

export function getProfile() {
  return apiFetch<Profile>('/me/profile');
}

export function updateProfile(data: UpdateProfilePayload) {
  return apiFetch<Profile>('/me/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteAccount() {
  return apiFetch<void>('/me', { method: 'DELETE' });
}