/**
 * Fills `data/base.json` (location + photo for each castle) from Wikidata and Wikimedia Commons.
 *
 *   npm run import:wikidata
 *
 * How a castle is matched to its Wikidata item:
 *   1. Wikidata: every castle item has "part of" (P361) "100 Fine Castles of Japan" (Q1139439), with
 *      the official number as the "series ordinal" (P1545) qualifier.
 *   2. ja.wikipedia: the article 日本100名城 lists the castles by number and links each to its article;
 *      the linked article's Wikidata item is the second, independent answer.
 *   3. `MANUAL_QIDS` below pins ambiguous castles after a manual check, and wins over 1 and 2.
 * When 1 and 2 disagree (and there is no manual entry) the script stops: decide, then add an entry.
 * Every item is then checked against `data/index.json`: its prefecture (P131, followed upwards) and
 * its Japanese name. Anything that does not fit is reported as suspicious at the end.
 *
 * The script is repeatable: it rebuilds base.json from scratch and prints what changed.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { z } from 'zod';
import {
  castleBaseSchema,
  castleIndexEntrySchema,
  type CastleBase,
  type CastleIndexEntry,
  type Photo,
} from '../src/data/schema.ts';
import {
  authorFromArtistHtml,
  chooseCoordinate,
  orderImages,
  cleanImageUrl,
  cleanLicenseUrl,
  distanceKm,
  isAllowedLicense,
  isPlaceholderAuthor,
  namesMatch,
  parseListArticle,
  prefectureFromLabel,
  type CoordinateChoice,
  type CoordinateStatement,
  type ImageStatement,
  type Rank,
} from './wikidata-helpers.ts';

// ---------------------------------------------------------------------------
// Manual decisions
// ---------------------------------------------------------------------------

/**
 * Items pinned by hand. Each was checked on Wikidata (prefecture, Japanese name, coordinates).
 * The automatic matching agrees with all of them today; pinning makes sure an edit on Wikidata or
 * Wikipedia cannot silently swap one of these easily-confused names for another castle.
 */
const MANUAL_QIDS: Record<string, string> = {
  // Not a castle but a group of Ainu chashi (fort) sites; the item is the national historic site
  // covering the whole group.
  '001-nemuro-peninsula-chashi': 'Q11110966',
  // The Ashikaga clan residence is the grounds of the temple Banna-ji; Wikidata has no separate item
  // for the residence, and the 100-castles list links to the temple.
  '015-ashikaga-clan-residence': 'Q2882839',
  // Takeda clan residence = Tsutsujigasaki-yakata (躑躅ヶ崎館), now Takeda Shrine, Kōfu.
  '024-takeda-clan-residence': 'Q11637200',
  // 一乗谷城 in the official list means the whole Ichijōdani Asakura ruins (the valley town and the
  // mountain castle above it); Wikidata has no separate item for the mountain castle.
  '037-ichijodani': 'Q2968274',
  // 名古屋城 in Nagoya, Aichi; not 名護屋城 (087) in Saga, also "Nagoya Castle" in English.
  '044-nagoya': 'Q648629',
  // 備中松山城 in Takahashi, Okayama; not Iyo Matsuyama (081).
  '068-bitchu-matsuyama': 'Q577273',
  // 鬼ノ城, an ancient (Kodai sanjō) mountain fortress in Sōja, Okayama.
  '069-kinojo': 'Q1064626',
  // 吉田郡山城 in Akitakata, Hiroshima; not the Kōriyama castles in Nara or Fukushima.
  '072-yoshida-koriyama': 'Q1036410',
  // 高松城 in Takamatsu, Kagawa (Sanuki); not Bitchū Takamatsu Castle in Okayama.
  '077-takamatsu': 'Q670725',
  // 松山城 in Matsuyama, Ehime (Iyo); not Bitchū Matsuyama (068) or other Matsuyama castles.
  '081-iyo-matsuyama': 'Q981357',
  // 大野城 on Mt. Shiōji above Ōnojō, Fukuoka (Wikidata places it in Umi): the 7th-century
  // Korean-style mountain fortress, not one of the many other Ōno castles.
  '086-ono': 'Q4503545',
  // 名護屋城 in Karatsu, Saga (Hizen), Hideyoshi's base for the Korea invasions; not Nagoya (044).
  '087-hizen-nagoya': 'Q711685',
  // The Yoshinogari site: a Yayoi-period moated settlement, not a castle.
  '088-yoshinogari': 'Q1049645',
};

/**
 * P18 images to use instead of Wikidata's choice, by Commons file name.
 */
const MANUAL_IMAGES: Record<string, string> = {
  // The photo picked for this example castle in PR #2 (CC BY-SA 2.0). Wikidata has since marked
  // another image as preferred; keep the reviewed one.
  '059-himeji': 'Himeji Castle, Hyōgo Prefecture; August 2018 (04).jpg',
};

/**
 * Authors for Commons files whose `Artist` field is empty or not a name, by file name. Each was read
 * from the file's description page or upload log, so the credit names the real photographer. An
 * entry only applies while that file is the one used.
 */
const MANUAL_AUTHORS: Record<string, string> = {
  // Author field says 投稿者が撮影 ("taken by the uploader"); Source field and upload: ブレイズマン.
  '松坂城1.jpg': 'ブレイズマン',
  'Odanij10.jpg': 'ブレイズマン',
  'Kannonjij7.jpg': 'ブレイズマン',
  'Takamatsu castle23.jpg': 'ブレイズマン',
  // Author field says デジタルカメラ ("digital camera"); Permission field: {{PD-user|前田左衛門佐}}.
  'Minowajyo.jpg': '前田左衛門佐',
  // No Author field. Uploaded by Fg2 with "I took this photo" and {{PD-self}}.
  'HiroshimaCastle.jpg': 'Fg2',
  // No Author field. Moved from English Wikipedia; licence tag {{PD-user-en|Fg2}}.
  'HiradoCastle3.jpg': 'Fg2 at English Wikipedia',
};

/** Coordinates to use instead of Wikidata's, when its P625 is wrong or points at the wrong part. */
const MANUAL_LOCATIONS: Record<string, { lat: number; lng: number; reason: string }> = {};

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

const USER_AGENT = 'HistoryAppCastleImport/0.1 (personal project; Wikidata/Commons import script)';
const LIST_ITEM = 'Q1139439'; // 100 Fine Castles of Japan (日本100名城)
const LIST_ARTICLE = '日本100名城';
const THUMB_WIDTH = 1280;
const BATCH_SIZE = 50; // wbgetentities and the Commons API take at most 50 ids/titles at once
const PAUSE_MS = 500; // between requests; everything runs one request at a time
const MAX_ATTEMPTS = 5;
/** A castle this far from its prefecture's other castles is reported as suspicious. */
const FAR_FROM_PREFECTURE_KM = 200;
/** Several P625 statements this far apart are reported, so someone can check the choice. */
const COORDINATE_SPREAD_KM = 1;

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const INDEX_PATH = `${ROOT}data/index.json`;
const BASE_PATH = `${ROOT}data/base.json`;

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** GET JSON, one request at a time, retrying 429 and 5xx responses with exponential backoff. */
async function getJson(url: string, params: Record<string, string>, accept = 'application/json') {
  const fullUrl = `${url}?${new URLSearchParams(params)}`;
  for (let attempt = 1; ; attempt++) {
    await sleep(PAUSE_MS);
    let retryAfterMs = 2 ** attempt * 1000;
    try {
      const response = await fetch(fullUrl, {
        headers: { 'User-Agent': USER_AGENT, Accept: accept },
      });
      if (response.ok) return (await response.json()) as unknown;
      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt >= MAX_ATTEMPTS) {
        throw new Error(`HTTP ${response.status} for ${fullUrl}`);
      }
      const retryAfter = Number(response.headers.get('retry-after'));
      if (Number.isFinite(retryAfter) && retryAfter > 0) retryAfterMs = retryAfter * 1000;
      console.warn(`  HTTP ${response.status}, retrying in ${retryAfterMs / 1000}s…`);
    } catch (error) {
      // Network errors (not HTTP errors, which are thrown above with their status) are retried too.
      if (error instanceof Error && error.message.startsWith('HTTP ')) throw error;
      if (attempt >= MAX_ATTEMPTS) throw error;
      console.warn(`  ${String(error)}, retrying in ${retryAfterMs / 1000}s…`);
    }
    await sleep(retryAfterMs);
  }
}

function chunks<T>(items: readonly T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

// ---------------------------------------------------------------------------
// API response shapes (only the parts we read)
// ---------------------------------------------------------------------------

const sparqlSchema = z.object({
  results: z.object({
    bindings: z.array(z.record(z.string(), z.object({ value: z.string() }))),
  }),
});

const rankSchema = z.enum(['preferred', 'normal', 'deprecated']);

const claimSchema = z.object({
  rank: rankSchema,
  mainsnak: z.object({
    snaktype: z.string(),
    datavalue: z.object({ value: z.unknown() }).optional(),
  }),
});

const entitySchema = z.object({
  id: z.string().optional(),
  missing: z.string().optional(),
  labels: z.record(z.string(), z.object({ value: z.string() })).optional(),
  sitelinks: z.record(z.string(), z.object({ title: z.string() })).optional(),
  claims: z.record(z.string(), z.array(claimSchema)).optional(),
});
type Entity = z.infer<typeof entitySchema>;

const entitiesSchema = z.object({ entities: z.record(z.string(), entitySchema) });

const coordinateValueSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  precision: z.number().nullable().optional(),
  globe: z.string(),
});

const parseSchema = z.object({ parse: z.object({ wikitext: z.string() }) });

const imageInfoSchema = z.object({
  query: z.object({
    normalized: z.array(z.object({ from: z.string(), to: z.string() })).optional(),
    pages: z.array(
      z.object({
        title: z.string(),
        missing: z.boolean().optional(),
        imageinfo: z
          .array(
            z.object({
              url: z.string(),
              thumburl: z.string().optional(),
              descriptionurl: z.string(),
              extmetadata: z.record(z.string(), z.object({ value: z.unknown() })).optional(),
            }),
          )
          .optional(),
      }),
    ),
  }),
});

// ---------------------------------------------------------------------------
// Fetching
// ---------------------------------------------------------------------------

async function sparql(query: string) {
  const json = await getJson(
    'https://query.wikidata.org/sparql',
    { query, format: 'json' },
    'application/sparql-results+json',
  );
  return sparqlSchema.parse(json).results.bindings;
}

const qidFromUri = (uri: string) => uri.replace('http://www.wikidata.org/entity/', '');

/** Source 1: number → QID from P361 "part of" Q1139439 with a P1545 ordinal. */
async function fetchListMembers() {
  const rows = await sparql(`
    SELECT ?item ?ordinal WHERE {
      ?item p:P361 ?statement .
      ?statement ps:P361 wd:${LIST_ITEM} .
      OPTIONAL { ?statement pq:P1545 ?ordinal }
    }`);
  const byNumber = new Map<number, string>();
  const withoutNumber: string[] = [];
  for (const row of rows) {
    const qid = qidFromUri(row.item!.value);
    const ordinal = Number(row.ordinal?.value);
    if (!Number.isInteger(ordinal) || ordinal < 1 || ordinal > 100) {
      withoutNumber.push(qid);
      continue;
    }
    const existing = byNumber.get(ordinal);
    if (existing && existing !== qid) {
      throw new Error(`Number ${ordinal} is on two Wikidata items: ${existing} and ${qid}`);
    }
    byNumber.set(ordinal, qid);
  }
  return { byNumber, withoutNumber };
}

/** Source 2: number → linked article (and its label) in the ja.wikipedia list, → QID via sitelinks. */
async function fetchListArticle() {
  const json = await getJson('https://ja.wikipedia.org/w/api.php', {
    action: 'parse',
    page: LIST_ARTICLE,
    prop: 'wikitext',
    format: 'json',
    formatversion: '2',
  });
  const entries = parseListArticle(parseSchema.parse(json).parse.wikitext);

  const qidByTitle = new Map<string, string>();
  const titles = [...new Set(entries.map((e) => e.title))];
  for (const batch of chunks(titles, BATCH_SIZE)) {
    const result = entitiesSchema.parse(
      await getJson('https://www.wikidata.org/w/api.php', {
        action: 'wbgetentities',
        sites: 'jawiki',
        titles: batch.join('|'),
        props: 'sitelinks',
        sitefilter: 'jawiki',
        format: 'json',
      }),
    );
    for (const entity of Object.values(result.entities)) {
      const title = entity.sitelinks?.jawiki?.title;
      if (entity.id && title) qidByTitle.set(title, entity.id);
    }
  }

  const byNumber = new Map<number, { qid: string | undefined; title: string; label: string }>();
  for (const entry of entries) {
    byNumber.set(entry.number, { ...entry, qid: qidByTitle.get(entry.title) });
  }
  return byNumber;
}

async function fetchEntities(qids: readonly string[]) {
  const entities = new Map<string, Entity>();
  for (const batch of chunks(qids, BATCH_SIZE)) {
    const result = entitiesSchema.parse(
      await getJson('https://www.wikidata.org/w/api.php', {
        action: 'wbgetentities',
        ids: batch.join('|'),
        props: 'labels|sitelinks|claims',
        languages: 'ja|en',
        sitefilter: 'jawiki',
        format: 'json',
      }),
    );
    for (const [id, entity] of Object.entries(result.entities)) {
      if (entity.missing !== undefined) throw new Error(`Wikidata item ${id} does not exist`);
      entities.set(id, entity);
    }
  }
  return entities;
}

/** Prefectures an item lies in, by following "located in" (P131) up to a prefecture of Japan. */
async function fetchPrefectures(qids: readonly string[]) {
  const rows = await sparql(`
    SELECT ?item ?prefectureLabel WHERE {
      VALUES ?item { ${qids.map((q) => `wd:${q}`).join(' ')} }
      ?item wdt:P131* ?prefecture .
      ?prefecture wdt:P31 wd:Q50337 .
      ?prefecture rdfs:label ?prefectureLabel . FILTER(LANG(?prefectureLabel) = "en")
    }`);
  const result = new Map<string, Set<string>>();
  for (const row of rows) {
    const qid = qidFromUri(row.item!.value);
    const set = result.get(qid) ?? new Set<string>();
    set.add(prefectureFromLabel(row.prefectureLabel!.value));
    result.set(qid, set);
  }
  return result;
}

interface PhotoResult {
  photo: Photo | null;
  problem?: string;
}

/** Commons metadata for each file name; returns a photo or the reason there is none. */
async function fetchPhotos(fileNames: readonly string[]) {
  const results = new Map<string, PhotoResult>();
  for (const batch of chunks([...new Set(fileNames)], BATCH_SIZE)) {
    const json = imageInfoSchema.parse(
      await getJson('https://commons.wikimedia.org/w/api.php', {
        action: 'query',
        titles: batch.map((name) => `File:${name}`).join('|'),
        prop: 'imageinfo',
        iiprop: 'url|extmetadata',
        iiurlwidth: String(THUMB_WIDTH),
        iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl',
        format: 'json',
        formatversion: '2',
      }),
    );
    // The API answers under the normalised title ("File:A_b.jpg" → "File:A b.jpg").
    const normalised = new Map(json.query.normalized?.map((n) => [n.from, n.to]));
    const pages = new Map(json.query.pages.map((page) => [page.title, page]));

    for (const name of batch) {
      const title = `File:${name}`;
      const page = pages.get(normalised.get(title) ?? title);
      const info = page?.imageinfo?.[0];
      if (!info) {
        results.set(name, { photo: null, problem: `file not found on Commons: ${name}` });
        continue;
      }
      const meta = (key: string) => {
        const value = info.extmetadata?.[key]?.value;
        return typeof value === 'string' ? value : undefined;
      };
      const license = meta('LicenseShortName')?.trim();
      const artist = authorFromArtistHtml(meta('Artist') ?? '');
      const author = MANUAL_AUTHORS[name.replace(/_/g, ' ')] ?? artist;
      if (!isAllowedLicense(license)) {
        results.set(name, { photo: null, problem: `licence not allowed: ${license ?? 'none'}` });
      } else if (!author) {
        results.set(name, { photo: null, problem: 'no author in the file description' });
      } else if (isPlaceholderAuthor(author)) {
        results.set(name, { photo: null, problem: `author is not a name: "${author}"` });
      } else {
        const licenseUrl = cleanLicenseUrl(meta('LicenseUrl'));
        results.set(name, {
          photo: {
            url: cleanImageUrl(info.thumburl ?? info.url),
            sourceUrl: info.descriptionurl,
            author,
            license,
            ...(licenseUrl ? { licenseUrl } : {}),
          },
        });
      }
    }
  }
  return results;
}

// ---------------------------------------------------------------------------
// Reading claims
// ---------------------------------------------------------------------------

function coordinateStatements(entity: Entity): CoordinateStatement[] {
  return (entity.claims?.P625 ?? []).flatMap((claim) => {
    const value = coordinateValueSchema.safeParse(claim.mainsnak.datavalue?.value);
    if (claim.mainsnak.snaktype !== 'value' || !value.success) return [];
    return [{ rank: claim.rank as Rank, ...value.data, precision: value.data.precision ?? null }];
  });
}

function imageStatements(entity: Entity): ImageStatement[] {
  return (entity.claims?.P18 ?? []).flatMap((claim) => {
    const value = claim.mainsnak.datavalue?.value;
    return claim.mainsnak.snaktype === 'value' && typeof value === 'string'
      ? [{ rank: claim.rank as Rank, fileName: value }]
      : [];
  });
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const index: CastleIndexEntry[] = z
    .array(castleIndexEntrySchema)
    .parse(JSON.parse(await readFile(INDEX_PATH, 'utf8')));
  const previous: CastleBase[] = z
    .array(castleBaseSchema)
    .parse(JSON.parse(await readFile(BASE_PATH, 'utf8')));
  const previousById = new Map(previous.map((entry) => [entry.id, entry]));

  const suspicious: string[] = [];
  const notes: string[] = [];

  // 1. Match castles to items --------------------------------------------------------------------
  console.log('Fetching the members of the 100 Fine Castles list on Wikidata…');
  const members = await fetchListMembers();
  console.log(`  ${members.byNumber.size} with a number, ${members.withoutNumber.length} without`);

  console.log(`Reading the ja.wikipedia article ${LIST_ARTICLE}…`);
  const article = await fetchListArticle();
  console.log(`  ${article.size} numbered rows`);

  const qidById = new Map<string, string>();
  const matchMethod = new Map<string, string>();
  const conflicts: string[] = [];
  const overridden: string[] = [];

  for (const castle of index) {
    const fromWikidata = members.byNumber.get(castle.number);
    const fromArticle = article.get(castle.number)?.qid;
    const manual = MANUAL_QIDS[castle.id];

    if (manual) {
      qidById.set(castle.id, manual);
      const agrees = [fromWikidata, fromArticle].filter(Boolean).every((q) => q === manual);
      matchMethod.set(castle.id, 'manual');
      overridden.push(
        `${castle.id} → ${manual}` +
          (agrees
            ? ''
            : ` (automatic: Wikidata ${fromWikidata ?? '–'}, article ${fromArticle ?? '–'})`),
      );
      if (!agrees) {
        suspicious.push(`${castle.id}: automatic matching disagrees with MANUAL_QIDS ${manual}`);
      }
    } else if (fromWikidata && fromArticle && fromWikidata !== fromArticle) {
      conflicts.push(
        `${castle.id}: Wikidata list says ${fromWikidata}, article says ${fromArticle}`,
      );
    } else if (fromWikidata ?? fromArticle) {
      qidById.set(castle.id, (fromWikidata ?? fromArticle)!);
      matchMethod.set(
        castle.id,
        fromWikidata && fromArticle ? 'both' : fromWikidata ? 'wikidata only' : 'article only',
      );
    } else {
      conflicts.push(`${castle.id}: not found in either source`);
    }
  }
  if (conflicts.length > 0) {
    console.error('\nCannot match these castles; check them and add them to MANUAL_QIDS:');
    for (const line of conflicts) console.error(`  ${line}`);
    process.exit(1);
  }
  const duplicates = [...qidById.values()].filter((q, i, all) => all.indexOf(q) !== i);
  if (duplicates.length > 0) throw new Error(`Same item used twice: ${duplicates.join(', ')}`);

  // 2. Fetch items and check them against the index -----------------------------------------------
  const qids = [...qidById.values()];
  console.log(`Fetching ${qids.length} items from Wikidata…`);
  const entities = await fetchEntities(qids);
  console.log('Looking up their prefectures…');
  const prefectures = await fetchPrefectures(qids);

  for (const castle of index) {
    const qid = qidById.get(castle.id)!;
    const entity = entities.get(qid)!;
    const found = prefectures.get(qid);
    if (!found?.has(castle.prefecture)) {
      suspicious.push(
        `${castle.id} (${qid}): prefecture on Wikidata is ${[...(found ?? [])].join('/') || 'unknown'}, expected ${castle.prefecture}`,
      );
    }
    const theirNames = [
      entity.labels?.ja?.value,
      entity.sitelinks?.jawiki?.title,
      // The text the 100-castles article shows for its link to this item is the official name.
      article.get(castle.number)?.qid === qid ? article.get(castle.number)?.label : undefined,
    ].filter((name): name is string => Boolean(name));
    if (!namesMatch([castle.nameJa, ...(castle.alternativeNames ?? [])], theirNames)) {
      suspicious.push(
        `${castle.id} (${qid}): Japanese name ${castle.nameJa} ≠ ${theirNames.join(' / ')}`,
      );
    }
  }

  // 3. Locations -----------------------------------------------------------------------------------
  const locations = new Map<string, CoordinateChoice | { lat: number; lng: number }>();
  for (const castle of index) {
    const qid = qidById.get(castle.id)!;
    const manual = MANUAL_LOCATIONS[castle.id];
    if (manual) {
      locations.set(castle.id, manual);
      notes.push(`${castle.id}: location from MANUAL_LOCATIONS (${manual.reason})`);
      continue;
    }
    const choice = chooseCoordinate(coordinateStatements(entities.get(qid)!));
    if (!choice) {
      suspicious.push(`${castle.id} (${qid}): no coordinates on Wikidata; castle left out`);
      continue;
    }
    locations.set(castle.id, choice);
    if (choice.candidates > 1) {
      const line =
        `${castle.id}: ${choice.candidates} coordinates, chose ${choice.lat}, ${choice.lng} ` +
        `(${choice.reason}; others within ${choice.spreadKm.toFixed(2)} km)`;
      if (choice.spreadKm > COORDINATE_SPREAD_KM) suspicious.push(line);
      else notes.push(line);
    }
  }

  for (const castle of index) {
    const here = locations.get(castle.id);
    const others = index
      .filter((c) => c.prefecture === castle.prefecture && c.id !== castle.id)
      .map((c) => locations.get(c.id))
      .filter((l) => l !== undefined);
    if (!here || others.length === 0) continue;
    const km = Math.min(...others.map((other) => distanceKm(here, other)));
    if (km > FAR_FROM_PREFECTURE_KM) {
      suspicious.push(
        `${castle.id}: ${Math.round(km)} km from the nearest other ${castle.prefecture} castle`,
      );
    }
  }

  // 4. Photos --------------------------------------------------------------------------------------
  // Candidate images per castle, in the order to try them.
  const imagesById = new Map<string, string[]>();
  for (const castle of index) {
    const manual = MANUAL_IMAGES[castle.id];
    if (manual) notes.push(`${castle.id}: image from MANUAL_IMAGES (${manual})`);
    const statements = imageStatements(entities.get(qidById.get(castle.id)!)!);
    imagesById.set(castle.id, manual ? [manual] : orderImages(statements));
  }
  const allImages = [...imagesById.values()].flat();
  console.log(`Fetching Commons metadata for ${new Set(allImages).size} images…`);
  const photos = await fetchPhotos(allImages);

  const missingPhoto: string[] = [];
  const output: CastleBase[] = [];
  for (const castle of index) {
    const location = locations.get(castle.id);
    if (!location) continue;
    const candidates = imagesById.get(castle.id) ?? [];
    const problems: string[] = [];
    let photo: Photo | null = null;
    for (const image of candidates) {
      const result = photos.get(image) ?? { photo: null, problem: `no metadata for ${image}` };
      if (result.photo) {
        photo = result.photo;
        break;
      }
      problems.push(`${image}: ${result.problem}`);
    }
    if (!photo) {
      missingPhoto.push(
        `${castle.id}: ${candidates.length === 0 ? 'no image (P18) on Wikidata' : problems.join('; ')}`,
      );
    } else if (problems.length > 0) {
      notes.push(`${castle.id}: skipped ${problems.join('; ')}`);
    }
    if (candidates.length > 1 && photo) {
      notes.push(`${castle.id}: ${candidates.length} images on Wikidata, used ${photo.sourceUrl}`);
    }
    output.push(
      castleBaseSchema.parse({
        id: castle.id,
        wikidataId: qidById.get(castle.id),
        location: { lat: location.lat, lng: location.lng },
        photo,
      }),
    );
  }

  // 5. Write ---------------------------------------------------------------------------------------
  const json = `${JSON.stringify(output, null, 2)}\n`;
  const config = (await prettier.resolveConfig(BASE_PATH)) ?? {};
  await writeFile(BASE_PATH, await prettier.format(json, { ...config, filepath: BASE_PATH }));

  // 6. Summary -------------------------------------------------------------------------------------
  const changes: string[] = [];
  for (const entry of output) {
    const before = previousById.get(entry.id);
    if (!before) continue;
    if (before.wikidataId !== entry.wikidataId) {
      changes.push(`${entry.id}: item ${before.wikidataId} → ${entry.wikidataId}`);
    }
    const moved = distanceKm(before.location, entry.location);
    if (moved > 0.001) changes.push(`${entry.id}: location moved ${(moved * 1000).toFixed(0)} m`);
    if (before.photo?.sourceUrl !== entry.photo?.sourceUrl) {
      changes.push(
        `${entry.id}: photo ${before.photo?.sourceUrl ?? 'none'} → ${entry.photo?.sourceUrl ?? 'none'}`,
      );
    } else if (JSON.stringify(before.photo) !== JSON.stringify(entry.photo)) {
      changes.push(`${entry.id}: same photo, credit or URL updated`);
    }
  }
  for (const id of previousById.keys()) {
    if (!output.some((entry) => entry.id === id)) changes.push(`${id}: removed`);
  }

  const methods = [...matchMethod.values()].reduce<Record<string, number>>((counts, m) => {
    counts[m] = (counts[m] ?? 0) + 1;
    return counts;
  }, {});
  const section = (title: string, lines: readonly string[]) => {
    console.log(`\n${title} (${lines.length})`);
    for (const line of lines) console.log(`  ${line}`);
  };

  console.log(`\nWrote ${output.length} castles to data/base.json`);
  console.log(
    `Matched: ${qidById.size}/${index.length} — ` +
      Object.entries(methods)
        .map(([method, count]) => `${count} ${method}`)
        .join(', '),
  );
  if (members.withoutNumber.length > 0) {
    console.log(`List members on Wikidata without a number: ${members.withoutNumber.join(', ')}`);
  }
  section('Manual overrides (MANUAL_QIDS)', overridden);
  section('Without a usable photo', missingPhoto);
  section('Choices and notes', notes);
  section('Changed since the previous base.json', changes);
  section('Suspicious — check these', suspicious);
}

await main();
