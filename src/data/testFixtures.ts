import type { CastleBase, CastleContent, CastleIndexEntry } from './schema.ts';

/** Small, valid records for unit tests. Override fields to create invalid ones. */

export function indexEntry(overrides: Partial<CastleIndexEntry> = {}): CastleIndexEntry {
  return {
    id: '059-himeji',
    number: 59,
    name: 'Himeji Castle',
    nameJa: '姫路城',
    prefecture: 'Hyōgo',
    ...overrides,
  };
}

export function baseRecord(overrides: Partial<CastleBase> = {}): CastleBase {
  return {
    id: '059-himeji',
    wikidataId: 'Q188754',
    location: { lat: 34.839444, lng: 134.693611 },
    photo: null,
    ...overrides,
  };
}

export function contentRecord(overrides: Partial<CastleContent> = {}): CastleContent {
  return {
    id: '059-himeji',
    summary:
      'A test summary that is long enough to pass validation, describing why this castle matters.',
    founded: { date: { year: 1346 }, by: 'Akamatsu Sadanori' },
    designations: [],
    architecture: {
      castleType: 'hirayamajiro',
      keep: { status: 'original' },
      features: ['A feature'],
    },
    holders: [{ name: 'Akamatsu clan', from: { year: 1346 } }],
    events: [
      {
        date: { year: 1346 },
        type: 'construction',
        title: 'Built',
        description: 'The castle is built.',
      },
    ],
    sources: [
      {
        title: 'Himeji Castle — Wikipedia',
        url: 'https://en.wikipedia.org/wiki/Himeji_Castle',
        accessed: '2026-12-05',
      },
    ],
    ...overrides,
  };
}
