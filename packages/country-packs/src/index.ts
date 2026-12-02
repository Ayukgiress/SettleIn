import caBcPack from '../ca-bc/pack.json';
import type { Pack } from './pack-types';

export type { Pack, PackItem } from './pack-types';

export { caBcPack };

export function getPack(country: string, region: string): Pack {
  if (country === 'CA' && region === 'BC') {
    return { ...caBcPack, id: 'ca-bc-1.0.0' } as Pack;
  }
  throw new Error(`No pack available for ${country}/${region}`);
}
