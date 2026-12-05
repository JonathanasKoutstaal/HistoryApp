import { describe, expect, it } from 'vitest';
import { buildCastles, CastleDataError } from './buildCastles.ts';
import { baseRecord, contentRecord, indexEntry } from './testFixtures.ts';

const odawara = indexEntry({
  id: '023-odawara',
  number: 23,
  name: 'Odawara Castle',
  nameJa: '小田原城',
  prefecture: 'Kanagawa',
});

describe('buildCastles', () => {
  it('merges index, base and content into one record per castle, in official order', () => {
    const castles = buildCastles({
      index: [indexEntry(), odawara],
      base: [baseRecord()],
      contentByRegion: { kinki: [contentRecord()], kanto: [] },
    });

    expect(castles.map((castle) => castle.id)).toEqual(['023-odawara', '059-himeji']);
    const himeji = castles[1];
    expect(himeji?.region).toBe('kinki');
    expect(himeji?.base?.wikidataId).toBe('Q188754');
    expect(himeji?.content?.founded.by).toBe('Akamatsu Sadanori');
    expect(castles[0]?.base).toBeUndefined();
    expect(castles[0]?.content).toBeUndefined();
  });

  it('reports which file is invalid', () => {
    expect(() =>
      buildCastles({ index: [indexEntry({ name: '' })], base: [], contentByRegion: {} }),
    ).toThrow(/data\/index\.json/);
  });

  it('rejects duplicate ids', () => {
    expect(() =>
      buildCastles({ index: [indexEntry(), indexEntry()], base: [], contentByRegion: {} }),
    ).toThrow(CastleDataError);
  });

  it('rejects base records for castles that are not in the index', () => {
    expect(() =>
      buildCastles({ index: [odawara], base: [baseRecord()], contentByRegion: {} }),
    ).toThrow(/not in data\/index\.json/);
  });

  it('rejects content in the wrong region file', () => {
    expect(() =>
      buildCastles({
        index: [indexEntry()],
        base: [],
        contentByRegion: { kanto: [contentRecord()] },
      }),
    ).toThrow(/belongs in data\/content\/kinki\.json/);
  });

  it('rejects content files that are not named after a region', () => {
    expect(() =>
      buildCastles({ index: [indexEntry()], base: [], contentByRegion: { kansai: [] } }),
    ).toThrow(/kansai\.json/);
  });
});
