import { z } from 'zod';
import {
  type Castle,
  castleBaseSchema,
  castleContentSchema,
  castleIndexEntrySchema,
  PREFECTURE_REGIONS,
  type Region,
  regionSchema,
} from './schema.ts';

export class CastleDataError extends Error {
  override name = 'CastleDataError';
}

/** Raw JSON from the data files, before validation. */
export interface RawCastleData {
  index: unknown;
  base: unknown;
  /** Content files keyed by region, e.g. `{ kinki: [...] }`. */
  contentByRegion: Record<string, unknown>;
}

function parse<T>(schema: z.ZodType<T>, value: unknown, file: string): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new CastleDataError(`Invalid data in ${file}:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

function assertUnique(ids: string[], file: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) throw new CastleDataError(`Duplicate castle id "${id}" in ${file}`);
    seen.add(id);
  }
}

/**
 * Validates the three data layers and merges them into one record per castle.
 * Throws a CastleDataError describing the first problem found.
 */
export function buildCastles(raw: RawCastleData): Castle[] {
  const index = parse(z.array(castleIndexEntrySchema), raw.index, 'data/index.json');
  assertUnique(
    index.map((entry) => entry.id),
    'data/index.json',
  );
  assertUnique(
    index.map((entry) => String(entry.number)),
    'data/index.json (numbers)',
  );
  const known = new Set(index.map((entry) => entry.id));

  const base = parse(z.array(castleBaseSchema), raw.base, 'data/base.json');
  assertUnique(
    base.map((record) => record.id),
    'data/base.json',
  );
  for (const record of base) {
    if (!known.has(record.id)) {
      throw new CastleDataError(`data/base.json: "${record.id}" is not in data/index.json`);
    }
  }

  const regionOf = new Map(index.map((entry) => [entry.id, PREFECTURE_REGIONS[entry.prefecture]]));
  const content = Object.entries(raw.contentByRegion).flatMap(([regionName, records]) => {
    const file = `data/content/${regionName}.json`;
    const region: Region = parse(regionSchema, regionName, `${file} (file name)`);
    const parsed = parse(z.array(castleContentSchema), records, file);
    for (const record of parsed) {
      const expected = regionOf.get(record.id);
      if (expected === undefined) {
        throw new CastleDataError(`${file}: "${record.id}" is not in data/index.json`);
      }
      if (expected !== region) {
        throw new CastleDataError(
          `${file}: "${record.id}" belongs in data/content/${expected}.json`,
        );
      }
    }
    return parsed;
  });
  assertUnique(
    content.map((record) => record.id),
    'data/content/*.json',
  );

  const baseById = new Map(base.map((record) => [record.id, record]));
  const contentById = new Map(content.map((record) => [record.id, record]));

  return [...index]
    .sort((a, b) => a.number - b.number)
    .map((entry) => ({
      ...entry,
      region: PREFECTURE_REGIONS[entry.prefecture],
      base: baseById.get(entry.id),
      content: contentById.get(entry.id),
    }));
}
