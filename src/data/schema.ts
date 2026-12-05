/**
 * The data contract for castle records.
 *
 * Castle data lives in three kinds of JSON file under `data/`:
 *   - `data/index.json`            the official list of the 100 Fine Castles (identity only)
 *   - `data/base.json`             facts imported from Wikidata/Commons (location, photo)
 *   - `data/content/<region>.json` researched history, written per region
 *
 * Every file is validated against these schemas, in tests and when the app loads the data.
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Regions and prefectures
// ---------------------------------------------------------------------------

/** Regions used to split the content files. */
export const REGIONS = [
  'hokkaido-tohoku',
  'kanto',
  'chubu',
  'kinki',
  'chugoku-shikoku',
  'kyushu-okinawa',
] as const;
export const regionSchema = z.enum(REGIONS);
export type Region = z.infer<typeof regionSchema>;

export const REGION_LABELS: Record<Region, string> = {
  'hokkaido-tohoku': 'Hokkaidō & Tōhoku',
  kanto: 'Kantō',
  chubu: 'Chūbu',
  kinki: 'Kinki',
  'chugoku-shikoku': 'Chūgoku & Shikoku',
  'kyushu-okinawa': 'Kyūshū & Okinawa',
};

/** All 47 prefectures and the region each belongs to. */
export const PREFECTURE_REGIONS = {
  Hokkaido: 'hokkaido-tohoku',
  Aomori: 'hokkaido-tohoku',
  Iwate: 'hokkaido-tohoku',
  Miyagi: 'hokkaido-tohoku',
  Akita: 'hokkaido-tohoku',
  Yamagata: 'hokkaido-tohoku',
  Fukushima: 'hokkaido-tohoku',
  Ibaraki: 'kanto',
  Tochigi: 'kanto',
  Gunma: 'kanto',
  Saitama: 'kanto',
  Chiba: 'kanto',
  Tokyo: 'kanto',
  Kanagawa: 'kanto',
  Niigata: 'chubu',
  Toyama: 'chubu',
  Ishikawa: 'chubu',
  Fukui: 'chubu',
  Yamanashi: 'chubu',
  Nagano: 'chubu',
  Gifu: 'chubu',
  Shizuoka: 'chubu',
  Aichi: 'chubu',
  Mie: 'kinki',
  Shiga: 'kinki',
  Kyoto: 'kinki',
  Osaka: 'kinki',
  Hyōgo: 'kinki',
  Nara: 'kinki',
  Wakayama: 'kinki',
  Tottori: 'chugoku-shikoku',
  Shimane: 'chugoku-shikoku',
  Okayama: 'chugoku-shikoku',
  Hiroshima: 'chugoku-shikoku',
  Yamaguchi: 'chugoku-shikoku',
  Tokushima: 'chugoku-shikoku',
  Kagawa: 'chugoku-shikoku',
  Ehime: 'chugoku-shikoku',
  Kōchi: 'chugoku-shikoku',
  Fukuoka: 'kyushu-okinawa',
  Saga: 'kyushu-okinawa',
  Nagasaki: 'kyushu-okinawa',
  Kumamoto: 'kyushu-okinawa',
  Ōita: 'kyushu-okinawa',
  Miyazaki: 'kyushu-okinawa',
  Kagoshima: 'kyushu-okinawa',
  Okinawa: 'kyushu-okinawa',
} as const satisfies Record<string, Region>;

export type Prefecture = keyof typeof PREFECTURE_REGIONS;
const PREFECTURES = Object.keys(PREFECTURE_REGIONS) as [Prefecture, ...Prefecture[]];
export const prefectureSchema = z.enum(PREFECTURES);

// ---------------------------------------------------------------------------
// Shared building blocks
// ---------------------------------------------------------------------------

/** `059-himeji`: the official number (3 digits) plus a slug of the name. */
export const castleIdSchema = z
  .string()
  .regex(/^\d{3}-[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Castle id must look like "059-himeji"');
export type CastleId = z.infer<typeof castleIdSchema>;

/**
 * A date in history. Years are in the Western calendar (negative = BC).
 * Only give a month/day when a source states a Western-calendar date.
 */
export const historicalDateSchema = z
  .strictObject({
    year: z.number().int().min(-1000).max(2100),
    month: z.number().int().min(1).max(12).optional(),
    day: z.number().int().min(1).max(31).optional(),
    /** Last year of a period, e.g. construction from 1601 to 1609. */
    endYear: z.number().int().min(-1000).max(2100).optional(),
    /** The year is approximate ("c. 1469"). */
    circa: z.boolean().optional(),
  })
  .refine((d) => d.day === undefined || d.month !== undefined, {
    message: 'A day needs a month',
    path: ['day'],
  })
  .refine((d) => d.endYear === undefined || d.endYear > d.year, {
    message: 'endYear must be after year',
    path: ['endYear'],
  });
export type HistoricalDate = z.infer<typeof historicalDateSchema>;

export const sourceSchema = z.strictObject({
  title: z.string().min(1),
  url: z.url(),
  /** When the source was read (YYYY-MM-DD). */
  accessed: z.iso.date(),
});
export type Source = z.infer<typeof sourceSchema>;

// ---------------------------------------------------------------------------
// data/index.json — the official list
// ---------------------------------------------------------------------------

export const castleIndexEntrySchema = z
  .strictObject({
    id: castleIdSchema,
    /** Official number in the 100 Fine Castles of Japan list (1–100). */
    number: z.number().int().min(1).max(100),
    name: z.string().min(1),
    nameJa: z.string().min(1),
    /** Other names the castle is known by, used for search. */
    alternativeNames: z.array(z.string().min(1)).optional(),
    prefecture: prefectureSchema,
  })
  .refine((e) => e.id.startsWith(`${String(e.number).padStart(3, '0')}-`), {
    message: 'Castle id must start with its 3-digit number',
    path: ['id'],
  });
export type CastleIndexEntry = z.infer<typeof castleIndexEntrySchema>;

// ---------------------------------------------------------------------------
// data/base.json — imported from Wikidata / Wikimedia Commons
// ---------------------------------------------------------------------------

/** Japan's extent, so that a swapped lat/lng is caught. */
export const locationSchema = z.strictObject({
  lat: z.number().min(24).max(46),
  lng: z.number().min(122).max(154),
});
export type Location = z.infer<typeof locationSchema>;

export const photoSchema = z.strictObject({
  /** Direct image URL (a Commons thumbnail of at most 1280 px wide). */
  url: z.url(),
  /** The Commons file page, linked in the credit. */
  sourceUrl: z.url(),
  author: z.string().min(1),
  license: z.string().min(1),
  licenseUrl: z.url().optional(),
});
export type Photo = z.infer<typeof photoSchema>;

export const castleBaseSchema = z.strictObject({
  id: castleIdSchema,
  wikidataId: z.string().regex(/^Q\d+$/, 'Wikidata id must look like "Q188754"'),
  location: locationSchema,
  photo: photoSchema.nullable(),
});
export type CastleBase = z.infer<typeof castleBaseSchema>;

// ---------------------------------------------------------------------------
// data/content/<region>.json — researched history
// ---------------------------------------------------------------------------

export const CASTLE_TYPES = [
  'yamajiro', // mountain castle
  'hirayamajiro', // hilltop castle on a plain
  'hirajiro', // flatland castle
  'yakata', // fortified residence
  'kodai-sanjo', // ancient (7th–8th century) mountain fortress
  'gusuku', // Ryukyuan castle
  'chashi', // Ainu fortification
  'star-fort', // Western-style bastion fort
  'moated-settlement', // prehistoric moated settlement
] as const;
export type CastleType = (typeof CASTLE_TYPES)[number];

export const KEEP_STATUSES = [
  'original', // surviving Edo-period-or-earlier keep
  'wooden-reconstruction', // rebuilt in traditional materials
  'concrete-reconstruction', // rebuilt in reinforced concrete
  'mock', // a keep in a form that never existed there (mogi tenshu)
  'lost', // a keep existed but is gone
  'never-built', // the castle never had a keep
] as const;
export type KeepStatus = (typeof KEEP_STATUSES)[number];

export const DESIGNATIONS = [
  'unesco-world-heritage',
  'national-treasure',
  'important-cultural-property',
  'special-historic-site',
  'historic-site',
] as const;
export type Designation = (typeof DESIGNATIONS)[number];

export const EVENT_TYPES = [
  'construction',
  'siege',
  'battle',
  'change-of-control',
  'destruction',
  'disaster',
  'reconstruction',
  'restoration',
  'designation',
  'other',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const CONFLICT_OUTCOMES = [
  'held', // defenders kept the castle
  'fell', // taken by force
  'surrendered', // handed over without being stormed
  'abandoned', // defenders left
  'inconclusive',
] as const;
export type ConflictOutcome = (typeof CONFLICT_OUTCOMES)[number];

export const partySchema = z.strictObject({
  /** "Satsuma army", "Later Hōjō clan". */
  side: z.string().min(1),
  commanders: z.array(z.string().min(1)).optional(),
  /** Free text so that estimates can be expressed: "about 14,000". */
  strength: z.string().min(1).optional(),
});
export type Party = z.infer<typeof partySchema>;

export const conflictSchema = z.strictObject({
  /** The war or campaign this was part of: "Satsuma Rebellion". */
  war: z.string().min(1).optional(),
  attackers: z.array(partySchema).min(1),
  defenders: z.array(partySchema).min(1),
  outcome: z.enum(CONFLICT_OUTCOMES),
});
export type Conflict = z.infer<typeof conflictSchema>;

const CONFLICT_EVENT_TYPES: readonly EventType[] = ['siege', 'battle'];

export const castleEventSchema = z
  .strictObject({
    date: historicalDateSchema,
    type: z.enum(EVENT_TYPES),
    title: z.string().min(1),
    description: z.string().min(1),
    /** Required for sieges and battles, not allowed otherwise. */
    conflict: conflictSchema.optional(),
    /** Where sources disagree, or other caveats. */
    note: z.string().min(1).optional(),
  })
  .superRefine((event, ctx) => {
    const isConflict = CONFLICT_EVENT_TYPES.includes(event.type);
    if (isConflict && !event.conflict) {
      ctx.addIssue({
        code: 'custom',
        message: `A ${event.type} needs conflict details`,
        path: ['conflict'],
      });
    }
    if (!isConflict && event.conflict) {
      ctx.addIssue({
        code: 'custom',
        message: 'Only sieges and battles can have conflict details',
        path: ['conflict'],
      });
    }
  });
export type CastleEvent = z.infer<typeof castleEventSchema>;

export const holderSchema = z.strictObject({
  /** "Ikeda clan", "Tokugawa shogunate (direct rule)". */
  name: z.string().min(1),
  nameJa: z.string().min(1).optional(),
  from: historicalDateSchema,
  to: historicalDateSchema.optional(),
  notableLords: z.array(z.string().min(1)).optional(),
  note: z.string().min(1).optional(),
});
export type Holder = z.infer<typeof holderSchema>;

export const architectureSchema = z.strictObject({
  castleType: z.enum(CASTLE_TYPES),
  keep: z.strictObject({
    status: z.enum(KEEP_STATUSES),
    /** Visible roof tiers (重). */
    outerStoreys: z.number().int().positive().optional(),
    /** Floors inside, above ground (階). */
    innerFloors: z.number().int().positive().optional(),
    basementFloors: z.number().int().positive().optional(),
    heightMetres: z.number().positive().optional(),
    note: z.string().min(1).optional(),
  }),
  features: z.array(z.string().min(1)).min(1),
});
export type Architecture = z.infer<typeof architectureSchema>;

export const visitingSchema = z.strictObject({
  /** Nearest station and how to get there. */
  access: z.string().min(1),
  openingHours: z.string().min(1).optional(),
  admission: z.string().min(1).optional(),
  bestSeason: z.string().min(1).optional(),
  website: z.url().optional(),
  /** Where the 100 Fine Castles stamp is kept. */
  stampLocation: z.string().min(1).optional(),
  /** Visiting info goes out of date: when it was last checked (YYYY-MM-DD). */
  lastChecked: z.iso.date(),
});
export type Visiting = z.infer<typeof visitingSchema>;

export const castleContentSchema = z.strictObject({
  id: castleIdSchema,
  nicknames: z.array(z.strictObject({ ja: z.string().min(1), en: z.string().min(1) })).optional(),
  /** Two to four sentences: why this castle matters. */
  summary: z.string().min(80),
  founded: z.strictObject({
    date: historicalDateSchema,
    by: z.string().min(1),
    note: z.string().min(1).optional(),
  }),
  designations: z.array(z.enum(DESIGNATIONS)),
  architecture: architectureSchema,
  /** Clans and families that held the castle, oldest first. */
  holders: z.array(holderSchema).min(1),
  /** Timeline, oldest first. */
  events: z.array(castleEventSchema).min(1),
  visiting: visitingSchema.optional(),
  sources: z.array(sourceSchema).min(1),
});
export type CastleContent = z.infer<typeof castleContentSchema>;

// ---------------------------------------------------------------------------
// The merged record the app works with
// ---------------------------------------------------------------------------

export interface Castle extends CastleIndexEntry {
  region: Region;
  /** Present once the Wikidata import has run for this castle. */
  base?: CastleBase;
  /** Present once the history for this castle has been written. */
  content?: CastleContent;
}
