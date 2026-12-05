import { describe, expect, it } from 'vitest';
import {
  castleBaseSchema,
  castleContentSchema,
  castleEventSchema,
  castleIndexEntrySchema,
  historicalDateSchema,
} from './schema.ts';
import { baseRecord, contentRecord, indexEntry } from './testFixtures.ts';

describe('historicalDateSchema', () => {
  it('accepts a year, a full date and a range', () => {
    expect(historicalDateSchema.safeParse({ year: 1346 }).success).toBe(true);
    expect(historicalDateSchema.safeParse({ year: 1877, month: 2, day: 19 }).success).toBe(true);
    expect(historicalDateSchema.safeParse({ year: 1601, endYear: 1609 }).success).toBe(true);
  });

  it('rejects a day without a month', () => {
    expect(historicalDateSchema.safeParse({ year: 1877, day: 19 }).success).toBe(false);
  });

  it('rejects a range that ends before it starts', () => {
    expect(historicalDateSchema.safeParse({ year: 1609, endYear: 1601 }).success).toBe(false);
  });
});

describe('castleIndexEntrySchema', () => {
  it('accepts a valid entry', () => {
    expect(castleIndexEntrySchema.safeParse(indexEntry()).success).toBe(true);
  });

  it('rejects an id that does not start with the castle number', () => {
    expect(castleIndexEntrySchema.safeParse(indexEntry({ number: 60 })).success).toBe(false);
  });

  it('rejects an unknown prefecture', () => {
    expect(castleIndexEntrySchema.safeParse({ ...indexEntry(), prefecture: 'Hyogo' }).success).toBe(
      false,
    );
  });
});

describe('castleBaseSchema', () => {
  it('rejects a location outside Japan, such as swapped lat/lng', () => {
    const swapped = baseRecord({ location: { lat: 134.69, lng: 34.84 } });
    expect(castleBaseSchema.safeParse(swapped).success).toBe(false);
  });
});

describe('castleEventSchema', () => {
  const siege = {
    date: { year: 1877 },
    type: 'siege',
    title: 'Siege',
    description: 'Besieged.',
    conflict: {
      attackers: [{ side: 'Satsuma army' }],
      defenders: [{ side: 'Government garrison' }],
      outcome: 'held',
    },
  };

  it('accepts a siege with conflict details', () => {
    expect(castleEventSchema.safeParse(siege).success).toBe(true);
  });

  it('requires conflict details for a siege', () => {
    expect(castleEventSchema.safeParse({ ...siege, conflict: undefined }).success).toBe(false);
  });

  it('does not allow conflict details on other event types', () => {
    expect(castleEventSchema.safeParse({ ...siege, type: 'construction' }).success).toBe(false);
  });
});

describe('castleContentSchema', () => {
  it('accepts a valid record', () => {
    expect(castleContentSchema.safeParse(contentRecord()).success).toBe(true);
  });

  it('requires at least one source', () => {
    expect(castleContentSchema.safeParse(contentRecord({ sources: [] })).success).toBe(false);
  });

  it('rejects unknown fields, catching typos', () => {
    expect(castleContentSchema.safeParse({ ...contentRecord(), sumary: 'typo' }).success).toBe(
      false,
    );
  });
});
