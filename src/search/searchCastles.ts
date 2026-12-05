import type { Castle } from '../data/schema.ts';

/** The Unicode block U+0300–U+036F: accents such as the macron in "ō" after NFD. */
const COMBINING_DIACRITICS = new RegExp('[\\u0300-\\u036f]', 'g');

/**
 * Lower-cases and strips Latin accents, so "goryokaku" finds "Goryōkaku".
 * Only the combining diacritics block is removed: Japanese dakuten (U+3099) stay intact.
 */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(COMBINING_DIACRITICS, '').toLowerCase().trim();
}

function searchableNames(castle: Castle): string[] {
  return [castle.name, castle.nameJa, ...(castle.alternativeNames ?? [])].map(normalize);
}

/**
 * Castles whose name, Japanese name or an alternative name contains the query.
 * Names that start with the query come first; otherwise the official order is kept.
 */
export function searchCastles(castles: readonly Castle[], query: string): Castle[] {
  const needle = normalize(query);
  if (needle === '') return [];

  const startsWith: Castle[] = [];
  const contains: Castle[] = [];
  for (const castle of castles) {
    const names = searchableNames(castle);
    if (names.some((name) => name.startsWith(needle))) startsWith.push(castle);
    else if (names.some((name) => name.includes(needle))) contains.push(castle);
  }
  return [...startsWith, ...contains];
}
