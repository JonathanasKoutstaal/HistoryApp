import type { CastleId } from '../data/schema.ts';

/**
 * Hash routes, so GitHub Pages needs no server rewrites:
 *   `#/`                  the map
 *   `#/castle/059-himeji` a castle's detail page
 */
export type Route = { name: 'map' } | { name: 'castle'; id: CastleId };

const CASTLE_ROUTE = /^#\/castle\/([^/?#]+)\/?$/;

export function parseHash(hash: string): Route {
  const match = CASTLE_ROUTE.exec(hash);
  if (match?.[1]) return { name: 'castle', id: decodeURIComponent(match[1]) };
  return { name: 'map' };
}

export function castleHash(id: CastleId): string {
  return `#/castle/${encodeURIComponent(id)}`;
}
