import caBcPack from '../ca-bc/pack.json';
import type { Pack } from './pack-types';

export type { Pack, PackItem } from './pack-types';

export { caBcPack };

const PACKS: Record<string, object> = {
  'CA/BC': caBcPack,
};

export function getPack(country: string, region: string): Pack {
  const key = `${country.toUpperCase()}/${region.toUpperCase()}`;
  const pack = PACKS[key];
  if (!pack) throw new Error(`No pack available for ${country}/${region}`);
  return { ...pack, id: `${key.toLowerCase().replace('/', '-')}-1.0.0` } as Pack;
}
