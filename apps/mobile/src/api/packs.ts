import { apiFetch } from './client';

export interface Pack {
  id: string;
  country: string;
  region: string;
  items: PackItem[];
}

export interface PackItem {
  key: string;
  title: string;
  description: string;
  category: string;
  steps: PackStep[];
  documents: PackDocument[];
}

export interface PackStep {
  key: string;
  title: string;
  description: string;
  dayOffset: number;
}

export interface PackDocument {
  key: string;
  title: string;
  type: 'have' | 'need';
  description: string;
}

export function getActivePack(country: string, region: string) {
  return apiFetch<Pack>(`/packs/${country}/${region}/active`);
}