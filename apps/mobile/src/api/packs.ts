import { getPack } from '@settlein/country-packs';
import type { Pack } from '@settlein/country-packs';

export type { Pack, PackItem } from '@settlein/country-packs';

export function getActivePack(country: string, region: string): Promise<Pack> {
  return Promise.resolve(getPack(country, region));
}
