import base from '../../data/base.json';
import index from '../../data/index.json';
import { buildCastles } from './buildCastles.ts';
import type { Castle, CastleId } from './schema.ts';

const contentFiles = import.meta.glob<unknown>('../../data/content/*.json', {
  eager: true,
  import: 'default',
});

/** `../../data/content/kinki.json` → `kinki` */
const contentByRegion = Object.fromEntries(
  Object.entries(contentFiles).map(([path, records]) => [
    path.replace(/^.*\/([^/]+)\.json$/, '$1'),
    records,
  ]),
);

/** All 100 castles in official order, validated at start-up. */
export const castles: readonly Castle[] = buildCastles({ index, base, contentByRegion });

const castlesById = new Map(castles.map((castle) => [castle.id, castle]));

export function getCastle(id: CastleId): Castle | undefined {
  return castlesById.get(id);
}
