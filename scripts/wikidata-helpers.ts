/**
 * Pure helpers for `import-wikidata.ts`: no network and no file access, so they can be unit-tested.
 */

// ---------------------------------------------------------------------------
// Authors: Commons `extmetadata.Artist` is HTML
// ---------------------------------------------------------------------------

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** Decodes the HTML character references that MediaWiki emits. Unknown names are left as they are. */
export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, ref: string) => {
    if (ref[0] === '#') {
      const code =
        ref[1] === 'x' || ref[1] === 'X' ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    return NAMED_ENTITIES[ref.toLowerCase()] ?? match;
  });
}

/** Turns an HTML fragment into plain text on one line. Hidden elements are left out. */
export function htmlToText(html: string): string {
  const withoutTags = html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(\w+)\b[^>]*\bstyle="[^"]*display:\s*none[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '');
  return decodeHtmlEntities(withoutTags).replace(/\s+/g, ' ').trim();
}

/**
 * Plain-text author name from a Commons `Artist` field. Besides removing HTML, this tidies what
 * uploaders and Commons templates leave in the field:
 *   - a wiki signature: "Name (User (talk) 00:34, 28 June 2009 (UTC))" → "Name (User)"
 *   - a leading "by": "by Monado" → "Monado"
 *   - Commons' {{Author assumed}} text: "No machine-readable author provided. X assumed (based on
 *     copyright claims)." → "X (assumed)"
 */
export function authorFromArtistHtml(html: string): string {
  const assumed =
    /^No machine-readable author provided\.\s*(.+?)\s+assumed \(based on copyright claims\)\.?$/i;
  return htmlToText(html)
    .replace(/\s*\((?:talk|会話|會話|トーク)\)/gi, '')
    .replace(/\s*\d{1,2}:\d{2}, \d{1,2} [A-Za-z]+ \d{4} \(UTC\)/g, '')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\(\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^by\s+/i, '')
    .replace(assumed, '$1 (assumed)');
}

/**
 * Texts that some uploaders put in the Author field instead of a name ("photographed by the
 * uploader", "digital camera", "own work"). They cannot be used as a credit.
 */
const PLACEHOLDER_AUTHORS = [
  '投稿者が撮影',
  '投稿者撮影',
  '自分で撮影',
  'デジタルカメラ',
  'own work',
  'see below',
];

export function isPlaceholderAuthor(author: string): boolean {
  return PLACEHOLDER_AUTHORS.includes(author.trim().toLowerCase());
}

// ---------------------------------------------------------------------------
// Photo URLs and licences
// ---------------------------------------------------------------------------

/** Removes the query string and fragment (Commons adds `utm_*` tracking parameters) from a URL. */
export function cleanImageUrl(url: string): string {
  const parsed = new URL(url);
  parsed.search = '';
  parsed.hash = '';
  return parsed.toString();
}

/** Licence deed URLs come as `http://` for older files; Creative Commons serves them over https. */
export function cleanLicenseUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const parsed = new URL(url.startsWith('//') ? `https:${url}` : url);
  if (parsed.hostname === 'creativecommons.org') parsed.protocol = 'https:';
  return parsed.toString();
}

/**
 * True for the licences the app may use: CC BY, CC BY-SA (any version or port), CC0 and public
 * domain. Anything with a NonCommercial or NoDerivatives clause, GFDL-only and unknown licences are
 * refused.
 */
export function isAllowedLicense(shortName: string | undefined): shortName is string {
  if (!shortName) return false;
  const name = shortName.trim().replace(/\s+/g, ' ').toUpperCase();
  if (/\b(NC|ND)\b/.test(name)) return false;
  return (
    /^CC[- ]BY(-SA)?([- ]\d(\.\d)?)?( [A-Z-]+)?$/.test(name) ||
    /^CC0( 1\.0)?$/.test(name) ||
    /^PUBLIC DOMAIN( MARK( 1\.0)?)?$/.test(name) ||
    /^PD(-[A-Z0-9-]+)?$/.test(name)
  );
}

// ---------------------------------------------------------------------------
// Choosing between several Wikidata statements
// ---------------------------------------------------------------------------

export type Rank = 'preferred' | 'normal' | 'deprecated';

export interface CoordinateStatement {
  rank: Rank;
  latitude: number;
  longitude: number;
  /** Degrees; smaller is more precise. Wikidata sometimes leaves it out. */
  precision: number | null;
  /** The globe item; only Earth (Q2) coordinates are usable. */
  globe: string;
}

export interface CoordinateChoice {
  lat: number;
  lng: number;
  /** How many usable statements there were. */
  candidates: number;
  /** Largest distance between the chosen point and any other candidate, in km. */
  spreadKm: number;
  reason: string;
}

const EARTH = 'http://www.wikidata.org/entity/Q2';

/**
 * Picks one coordinate from an item's P625 statements: deprecated ones and other globes are ignored,
 * a preferred-rank statement wins, and otherwise the most precise one (the first on a tie).
 * Returns undefined when nothing is usable.
 */
export function chooseCoordinate(
  statements: readonly CoordinateStatement[],
): CoordinateChoice | undefined {
  const usable = statements.filter((s) => s.rank !== 'deprecated' && s.globe === EARTH);
  if (usable.length === 0) return undefined;

  const preferred = usable.filter((s) => s.rank === 'preferred');
  const pool = preferred.length > 0 ? preferred : usable;
  const precisionOf = (s: CoordinateStatement) => s.precision ?? Number.POSITIVE_INFINITY;
  const chosen = pool.reduce((best, s) => (precisionOf(s) < precisionOf(best) ? s : best));

  let reason = 'only statement';
  if (usable.length > 1) {
    if (preferred.length === 1) reason = 'preferred rank';
    else if (pool.some((s) => precisionOf(s) !== precisionOf(chosen))) reason = 'most precise';
    else reason = 'first statement';
  }

  const spreadKm = Math.max(
    0,
    ...usable.map((s) =>
      distanceKm(
        { lat: chosen.latitude, lng: chosen.longitude },
        { lat: s.latitude, lng: s.longitude },
      ),
    ),
  );

  return {
    lat: roundCoordinate(chosen.latitude),
    lng: roundCoordinate(chosen.longitude),
    candidates: usable.length,
    spreadKm,
    reason,
  };
}

/** Six decimals is about 10 cm: more than Wikidata's precision ever is. */
export function roundCoordinate(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

export interface ImageStatement {
  rank: Rank;
  fileName: string;
}

/**
 * P18 images in the order to try them: preferred rank first, then the others as listed on
 * Wikidata; deprecated ones never. The first one with a usable licence and author is used.
 */
export function orderImages(statements: readonly ImageStatement[]): string[] {
  const usable = statements.filter((s) => s.rank !== 'deprecated');
  return [
    ...usable.filter((s) => s.rank === 'preferred'),
    ...usable.filter((s) => s.rank !== 'preferred'),
  ].map((s) => s.fileName);
}

// ---------------------------------------------------------------------------
// Geography
// ---------------------------------------------------------------------------

export interface LatLng {
  lat: number;
  lng: number;
}

/** Great-circle distance in kilometres (haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** "Hyōgo Prefecture" → "Hyōgo", "Tokyo" → "Tokyo": English Wikidata labels to our prefecture names. */
export function prefectureFromLabel(label: string): string {
  return label.replace(/\s+Prefecture$/i, '').trim();
}

// ---------------------------------------------------------------------------
// Matching
// ---------------------------------------------------------------------------

export interface ListArticleEntry {
  number: number;
  /** The linked ja.wikipedia article. */
  title: string;
  /** The text shown for the link in the list, which is the official name. */
  label: string;
}

/**
 * Reads the official number and linked article of each castle from the wikitext of the ja.wikipedia
 * article 日本100名城. Each table row starts with the number (`{{center|59}}` or `{{nowrap|100}}`),
 * and the next line is a header cell whose first link is the castle's article.
 */
export function parseListArticle(wikitext: string): ListArticleEntry[] {
  const entries: ListArticleEntry[] = [];
  const row = /^\|\s*\{\{(?:center|nowrap)\|(\d{1,3})\}\}\s*\n!([^\n]*)/gm;
  for (const match of wikitext.matchAll(row)) {
    const link = /\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]/.exec(match[2] ?? '');
    if (!link?.[1]) continue;
    const title = link[1].trim();
    entries.push({ number: Number(match[1]), title, label: (link[2] ?? title).trim() });
  }
  return entries;
}

/** Drops a ja.wikipedia disambiguator: "福山城 (備後国)" → "福山城". */
export function stripDisambiguator(title: string): string {
  return title.replace(/\s*[（(][^）)]*[）)]\s*$/, '').trim();
}

/**
 * True when any of the names we know for a castle and any of the names Wikidata/Wikipedia use for the
 * item are the same, or one contains the other ("会津若松城" contains "若松城").
 */
export function namesMatch(ourNames: readonly string[], theirNames: readonly string[]): boolean {
  const norm = (s: string) => stripDisambiguator(s).replace(/\s+/g, '');
  const ours = ourNames.map(norm).filter(Boolean);
  const theirs = theirNames.map(norm).filter(Boolean);
  return ours.some((a) => theirs.some((b) => a === b || a.includes(b) || b.includes(a)));
}
