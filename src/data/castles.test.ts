/**
 * Checks on the real data files. These run in CI, so a data pull request
 * cannot be merged while any castle record is invalid.
 */
import { describe, expect, it } from 'vitest';
import { castles, getCastle } from './castles.ts';
import { REGIONS } from './schema.ts';

const contentFiles = Object.keys(import.meta.glob('../../data/content/*.json'));

describe('castle data', () => {
  it('contains the official 100 castles, numbered 1 to 100', () => {
    expect(castles).toHaveLength(100);
    expect(castles.map((castle) => castle.number)).toEqual(
      Array.from({ length: 100 }, (_, i) => i + 1),
    );
  });

  it('has one content file per region', () => {
    const regions = contentFiles.map((path) => path.replace(/^.*\/([^/]+)\.json$/, '$1')).sort();
    expect(regions).toEqual([...REGIONS].sort());
  });

  it('includes the example castles with location, photo and history', () => {
    for (const id of ['023-odawara', '059-himeji', '092-kumamoto']) {
      const castle = getCastle(id);
      expect(castle?.base?.photo, id).toBeTruthy();
      expect(castle?.content, id).toBeDefined();
    }
  });

  describe.each(castles.filter((castle) => castle.content))('$id', (castle) => {
    const content = castle.content!;

    it('lists events oldest first', () => {
      const years = content.events.map((event) => event.date.year);
      expect(years).toEqual([...years].sort((a, b) => a - b));
    });

    it('lists holders oldest first', () => {
      const years = content.holders.map((holder) => holder.from.year);
      expect(years).toEqual([...years].sort((a, b) => a - b));
    });

    it('has base data (location) so it can appear on the map', () => {
      expect(castle.base).toBeDefined();
    });
  });
});
