import { describe, expect, it } from 'vitest';
import { castleHash, parseHash } from './route.ts';

describe('parseHash', () => {
  it('reads a castle route', () => {
    expect(parseHash('#/castle/059-himeji')).toEqual({ name: 'castle', id: '059-himeji' });
    expect(parseHash('#/castle/059-himeji/')).toEqual({ name: 'castle', id: '059-himeji' });
  });

  it('falls back to the map for anything else', () => {
    expect(parseHash('')).toEqual({ name: 'map' });
    expect(parseHash('#/')).toEqual({ name: 'map' });
    expect(parseHash('#/castle/')).toEqual({ name: 'map' });
    expect(parseHash('#/somewhere/else')).toEqual({ name: 'map' });
  });

  it('round-trips with castleHash', () => {
    expect(parseHash(castleHash('092-kumamoto'))).toEqual({ name: 'castle', id: '092-kumamoto' });
  });
});
