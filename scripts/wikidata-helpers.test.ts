// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  authorFromArtistHtml,
  chooseCoordinate,
  cleanImageUrl,
  cleanLicenseUrl,
  decodeHtmlEntities,
  distanceKm,
  htmlToText,
  isAllowedLicense,
  isPlaceholderAuthor,
  namesMatch,
  orderImages,
  parseListArticle,
  prefectureFromLabel,
  stripDisambiguator,
  type CoordinateStatement,
} from './wikidata-helpers.ts';

describe('decodeHtmlEntities', () => {
  it('decodes named and numeric references', () => {
    expect(decodeHtmlEntities('A &amp; B &#039;C&#39; &#x4E2D; &quot;D&quot;')).toBe(
      'A & B \'C\' 中 "D"',
    );
  });

  it('leaves unknown names alone', () => {
    expect(decodeHtmlEntities('&bogus; &amp')).toBe('&bogus; &amp');
  });
});

describe('htmlToText', () => {
  it('removes tags and collapses whitespace', () => {
    expect(htmlToText('<a href="//commons.wikimedia.org/wiki/User:A">Alice</a>\n <b>B</b>')).toBe(
      'Alice B',
    );
  });

  it('leaves out hidden elements', () => {
    expect(htmlToText('Unknown author<span style="display: none;">Unknown author</span>')).toBe(
      'Unknown author',
    );
  });
});

describe('authorFromArtistHtml', () => {
  it('turns a linked user name into plain text', () => {
    const html =
      '<a href="//commons.wikimedia.org/w/index.php?title=User:Akonnchiroll&amp;action=edit&amp;redlink=1" class="new">Akonnchiroll</a>';
    expect(authorFromArtistHtml(html)).toBe('Akonnchiroll');
  });

  it('keeps text around links', () => {
    const html =
      '<a href="https://en.wikipedia.org/wiki/ja:User:Birdman" class="extiw">Birdman</a> at <a href="https://en.wikipedia.org/wiki/ja:" class="extiw">Japanese Wikipedia</a>';
    expect(authorFromArtistHtml(html)).toBe('Birdman at Japanese Wikipedia');
  });

  it('drops a wiki signature', () => {
    const html =
      'takami torao (<a href="//commons.wikimedia.org/wiki/User:Koiroha">Koiroha</a> (<a href="//commons.wikimedia.org/wiki/User_talk:Koiroha"><span class="signature-talk">talk</span></a>) 00:34, 28 June 2009 (UTC))';
    expect(authorFromArtistHtml(html)).toBe('takami torao (Koiroha)');
    expect(authorFromArtistHtml('kahusi (<a href="x">會話</a>)')).toBe('kahusi');
  });

  it('drops a leading "by"', () => {
    expect(authorFromArtistHtml('by <a href="x">Monado</a>')).toBe('Monado');
  });

  it("shortens Commons' assumed-author text", () => {
    expect(
      authorFromArtistHtml(
        'No machine-readable author provided. <a href="x">FlyMeToFullmoon</a> assumed (based on copyright claims).',
      ),
    ).toBe('FlyMeToFullmoon (assumed)');
  });

  it('returns an empty string when there is no text', () => {
    expect(authorFromArtistHtml('<span></span>')).toBe('');
  });
});

describe('isPlaceholderAuthor', () => {
  it('recognises texts that are not names', () => {
    expect(isPlaceholderAuthor('投稿者が撮影')).toBe(true);
    expect(isPlaceholderAuthor('Own work')).toBe(true);
    expect(isPlaceholderAuthor('663highland')).toBe(false);
    expect(isPlaceholderAuthor('Unknown author')).toBe(false);
  });
});

describe('cleanImageUrl', () => {
  it('strips tracking parameters from a thumbnail URL', () => {
    expect(
      cleanImageUrl(
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/Odawara-jo.jpg/1280px-Odawara-jo.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      ),
    ).toBe(
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/Odawara-jo.jpg/1280px-Odawara-jo.jpg',
    );
  });

  it('keeps percent-encoding in the path', () => {
    const url =
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Himeji_Castle%2C_Hy%C5%8Dgo.jpg/1280px-Himeji_Castle%2C_Hy%C5%8Dgo.jpg#x';
    expect(cleanImageUrl(url)).toBe(url.replace('#x', ''));
  });
});

describe('cleanLicenseUrl', () => {
  it('upgrades Creative Commons deeds to https', () => {
    expect(cleanLicenseUrl('http://creativecommons.org/licenses/by-sa/3.0/')).toBe(
      'https://creativecommons.org/licenses/by-sa/3.0/',
    );
  });

  it('handles protocol-relative and missing URLs', () => {
    expect(cleanLicenseUrl('//creativecommons.org/publicdomain/zero/1.0/')).toBe(
      'https://creativecommons.org/publicdomain/zero/1.0/',
    );
    expect(cleanLicenseUrl(undefined)).toBeUndefined();
    expect(cleanLicenseUrl('')).toBeUndefined();
  });
});

describe('isAllowedLicense', () => {
  it.each([
    'CC BY 4.0',
    'CC BY-SA 2.0',
    'CC BY-SA 2.1 jp',
    'CC BY 2.5',
    'CC0',
    'CC0 1.0',
    'Public domain',
    'Public Domain Mark 1.0',
  ])('allows %s', (name) => {
    expect(isAllowedLicense(name)).toBe(true);
  });

  it.each([
    'CC BY-NC 4.0',
    'CC BY-NC-SA 2.0',
    'CC BY-ND 4.0',
    'GFDL',
    'Attribution',
    'Copyrighted free use',
    '',
    undefined,
  ])('refuses %s', (name) => {
    expect(isAllowedLicense(name)).toBe(false);
  });
});

const EARTH = 'http://www.wikidata.org/entity/Q2';
const statement = (overrides: Partial<CoordinateStatement>): CoordinateStatement => ({
  rank: 'normal',
  latitude: 35,
  longitude: 135,
  precision: 0.0002777,
  globe: EARTH,
  ...overrides,
});

describe('chooseCoordinate', () => {
  it('returns undefined when there are no usable statements', () => {
    expect(chooseCoordinate([])).toBeUndefined();
    expect(chooseCoordinate([statement({ rank: 'deprecated' })])).toBeUndefined();
    expect(
      chooseCoordinate([statement({ globe: 'http://www.wikidata.org/entity/Q405' })]),
    ).toBeUndefined();
  });

  it('uses a single statement and rounds to six decimals', () => {
    const choice = chooseCoordinate([
      statement({ latitude: 35.250833333333, longitude: 139.15361111111, precision: null }),
    ]);
    expect(choice).toEqual({
      lat: 35.250833,
      lng: 139.153611,
      candidates: 1,
      spreadKm: 0,
      reason: 'only statement',
    });
  });

  it('prefers a preferred-rank statement over a more precise one', () => {
    const choice = chooseCoordinate([
      statement({ latitude: 35.1, precision: 1e-6 }),
      statement({ latitude: 35.2, rank: 'preferred' }),
    ]);
    expect(choice?.lat).toBe(35.2);
    expect(choice?.reason).toBe('preferred rank');
  });

  it('otherwise takes the most precise statement', () => {
    const choice = chooseCoordinate([
      statement({ latitude: 35.687, longitude: 138.577, precision: 0.000277 }),
      statement({ latitude: 35.68686389, longitude: 138.57746389, precision: 1e-6 }),
    ]);
    expect(choice?.lat).toBe(35.686864);
    expect(choice?.reason).toBe('most precise');
    expect(choice?.candidates).toBe(2);
    expect(choice?.spreadKm).toBeLessThan(0.1);
  });

  it('takes the first on a tie and reports how far apart the candidates are', () => {
    const choice = chooseCoordinate([
      statement({ latitude: 35 }),
      statement({ latitude: 35.1 }),
      statement({ latitude: 35.2, rank: 'deprecated' }),
    ]);
    expect(choice?.lat).toBe(35);
    expect(choice?.reason).toBe('first statement');
    expect(choice?.candidates).toBe(2);
    expect(choice?.spreadKm).toBeCloseTo(11.1, 1);
  });
});

describe('orderImages', () => {
  it('puts preferred images first and leaves out deprecated ones', () => {
    expect(
      orderImages([
        { rank: 'normal', fileName: 'a.jpg' },
        { rank: 'deprecated', fileName: 'b.jpg' },
        { rank: 'preferred', fileName: 'c.jpg' },
        { rank: 'normal', fileName: 'd.jpg' },
      ]),
    ).toEqual(['c.jpg', 'a.jpg', 'd.jpg']);
  });
});

describe('distanceKm', () => {
  it('measures great-circle distance', () => {
    // Himeji Castle to Osaka Castle is about 78 km in a straight line.
    const himeji = { lat: 34.839444, lng: 134.693611 };
    const osaka = { lat: 34.687222, lng: 135.525833 };
    expect(distanceKm(himeji, osaka)).toBeGreaterThan(75);
    expect(distanceKm(himeji, osaka)).toBeLessThan(80);
    expect(distanceKm(himeji, himeji)).toBe(0);
  });
});

describe('prefectureFromLabel', () => {
  it('drops the "Prefecture" suffix', () => {
    expect(prefectureFromLabel('Hyōgo Prefecture')).toBe('Hyōgo');
    expect(prefectureFromLabel('Tokyo')).toBe('Tokyo');
  });
});

describe('parseListArticle', () => {
  const wikitext = [
    '{| class="wikitable"',
    '|-',
    '| {{center|1}}',
    '! [[根室半島チャシ跡群]]',
    '|rowspan=3|[[北海道]]',
    '|-',
    '| {{center|12}}',
    '! {{nowrap|[[若松城|会津若松城]]}}',
    '|-',
    '| {{center|15}}',
    '!nowrap="nowrap"|[[鑁阿寺|足利氏館]]<br>（[[鑁阿寺]]）',
    '|-',
    '| {{nowrap|100}}',
    '! {{nowrap|[[首里城]]}}',
    '|}',
    '* {{center|5}} not a table row',
  ].join('\n');

  it('reads the number, linked article and shown name of each row', () => {
    expect(parseListArticle(wikitext)).toEqual([
      { number: 1, title: '根室半島チャシ跡群', label: '根室半島チャシ跡群' },
      { number: 12, title: '若松城', label: '会津若松城' },
      { number: 15, title: '鑁阿寺', label: '足利氏館' },
      { number: 100, title: '首里城', label: '首里城' },
    ]);
  });
});

describe('names', () => {
  it('strips a disambiguator', () => {
    expect(stripDisambiguator('福山城 (備後国)')).toBe('福山城');
    expect(stripDisambiguator('岡城（豊後国）')).toBe('岡城');
    expect(stripDisambiguator('姫路城')).toBe('姫路城');
  });

  it('matches equal names and names that contain each other', () => {
    expect(namesMatch(['姫路城'], ['姫路城'])).toBe(true);
    expect(namesMatch(['会津若松城'], ['若松城'])).toBe(true);
    expect(namesMatch(['郡山城', '吉田郡山城'], ['吉田郡山城'])).toBe(true);
    expect(namesMatch(['福山城'], ['福山城 (備後国)'])).toBe(true);
  });

  it('does not match different names', () => {
    expect(namesMatch(['名古屋城'], ['名護屋城'])).toBe(false);
    expect(namesMatch(['松阪城'], ['松坂城'])).toBe(false);
  });
});
