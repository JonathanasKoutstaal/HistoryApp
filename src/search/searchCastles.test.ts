import { describe, expect, it } from 'vitest';
import type { Castle } from '../data/schema.ts';
import { indexEntry } from '../data/testFixtures.ts';
import { normalize, searchCastles } from './searchCastles.ts';

function castle(overrides: Parameters<typeof indexEntry>[0]): Castle {
  return { ...indexEntry(overrides), region: 'kinki' };
}

const castles: Castle[] = [
  castle({ id: '002-goryokaku', number: 2, name: 'Goryōkaku', nameJa: '五稜郭' }),
  castle({
    id: '054-osaka',
    number: 54,
    name: 'Osaka Castle',
    nameJa: '大坂城',
    alternativeNames: ['Ōsaka-jō'],
  }),
  castle({ id: '059-himeji', number: 59, name: 'Himeji Castle', nameJa: '姫路城' }),
  castle({
    id: '073-matsuyama-iyo',
    number: 73,
    name: 'Matsuyama Castle (Iyo)',
    nameJa: '松山城',
    alternativeNames: ['Iyo-Matsuyama Castle'],
  }),
];

const names = (results: Castle[]) => results.map((result) => result.name);

describe('normalize', () => {
  it('lower-cases and removes Latin accents', () => {
    expect(normalize('  Ōsaka-JŌ ')).toBe('osaka-jo');
  });

  it('keeps Japanese voiced marks intact', () => {
    expect(normalize('ガ')).not.toBe(normalize('カ'));
  });
});

describe('searchCastles', () => {
  it('returns nothing for an empty query', () => {
    expect(searchCastles(castles, '   ')).toEqual([]);
  });

  it('matches the English name, ignoring case', () => {
    expect(names(searchCastles(castles, 'HIMEJI'))).toEqual(['Himeji Castle']);
  });

  it('matches without typing macrons', () => {
    expect(names(searchCastles(castles, 'goryokaku'))).toEqual(['Goryōkaku']);
  });

  it('matches the Japanese name', () => {
    expect(names(searchCastles(castles, '姫路'))).toEqual(['Himeji Castle']);
  });

  it('matches alternative names', () => {
    expect(names(searchCastles(castles, 'osaka-jo'))).toEqual(['Osaka Castle']);
    expect(names(searchCastles(castles, 'iyo-mats'))).toEqual(['Matsuyama Castle (Iyo)']);
  });

  it('lists names that start with the query first, then official order', () => {
    const results = names(searchCastles(castles, 'castle'));
    expect(results).toEqual(['Osaka Castle', 'Himeji Castle', 'Matsuyama Castle (Iyo)']);

    // "Matsuyama…" starts with "ma"; "Himeji" and "Goryōkaku" don't contain it at all.
    expect(names(searchCastles(castles, 'ma'))).toEqual(['Matsuyama Castle (Iyo)']);
  });

  it('returns nothing when no castle matches', () => {
    expect(searchCastles(castles, 'edinburgh')).toEqual([]);
  });
});
