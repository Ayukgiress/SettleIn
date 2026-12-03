import { apiFetch } from './client';

export interface ActivePackResponse {
  id: string;
  countryCode: string;
  region: string;
  version: number;
  content: Record<string, unknown>;
  publishedAt: string;
}

export function getActivePack(country: string, region: string) {
  return apiFetch<ActivePackResponse>(`/packs/${country}/${region}/active`);
}
