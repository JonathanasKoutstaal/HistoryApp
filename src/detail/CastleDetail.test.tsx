import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Castle } from '../data/schema.ts';
import { baseRecord, contentRecord, indexEntry } from '../data/testFixtures.ts';
import { CastleDetail } from './CastleDetail.tsx';

const identity = { ...indexEntry(), region: 'kinki' } as const;

const withoutContent: Castle = { ...identity, base: baseRecord() };

const withContent: Castle = {
  ...identity,
  base: baseRecord({
    photo: {
      url: 'https://upload.wikimedia.org/himeji.jpg',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Himeji.jpg',
      author: 'A. Photographer',
      license: 'CC BY-SA 2.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
    },
  }),
  content: contentRecord({
    nicknames: [{ ja: '白鷺城', en: 'White Heron Castle' }],
    founded: {
      date: { year: 1346 },
      by: 'Akamatsu Sadanori',
      note: 'Some sources give 1333.',
    },
    designations: ['unesco-world-heritage', 'national-treasure'],
    architecture: {
      castleType: 'hirayamajiro',
      keep: { status: 'original', outerStoreys: 5, innerFloors: 6, heightMetres: 46.4 },
      features: ['Maze-like gate system'],
    },
    holders: [
      {
        name: 'Ikeda clan',
        nameJa: '池田氏',
        from: { year: 1600 },
        to: { year: 1617 },
        notableLords: ['Ikeda Terumasa'],
      },
    ],
    events: [
      {
        date: { year: 1601, endYear: 1609 },
        type: 'construction',
        title: 'Rebuilt by Ikeda Terumasa',
        description: 'The present keep is built.',
      },
      {
        date: { year: 1877, month: 2 },
        type: 'siege',
        title: 'Siege of the castle',
        description: 'The castle is besieged.',
        note: 'Numbers vary between sources.',
        conflict: {
          war: 'Satsuma Rebellion',
          attackers: [{ side: 'Satsuma army', commanders: ['Saigō Takamori'], strength: '14,000' }],
          defenders: [{ side: 'Imperial garrison', commanders: ['Tani Tateki'] }],
          outcome: 'held',
        },
      },
    ],
    visiting: {
      access: '15 minutes on foot from the station',
      admission: '1,000 yen',
      website: 'https://www.example.jp/castle',
      lastChecked: '2026-11-01',
    },
  }),
};

describe('CastleDetail', () => {
  describe('without content', () => {
    it('shows the castle identity and a "coming soon" message', () => {
      render(<CastleDetail castle={withoutContent} onBack={vi.fn()} />);

      expect(screen.getByRole('heading', { level: 2, name: 'Himeji Castle' })).toBeInTheDocument();
      expect(screen.getByText('姫路城')).toBeInTheDocument();
      expect(screen.getByText('No. 59 · Hyōgo · Kinki')).toBeInTheDocument();
      expect(screen.getByText(/still being researched/)).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Timeline' })).not.toBeInTheDocument();
    });

    it('goes back to the map', async () => {
      const onBack = vi.fn();
      render(<CastleDetail castle={withoutContent} onBack={onBack} />);

      await userEvent.click(screen.getByRole('button', { name: /map/i }));

      expect(onBack).toHaveBeenCalledOnce();
    });
  });

  describe('with content', () => {
    it('shows the photo with a credit linked to Commons', () => {
      render(<CastleDetail castle={withContent} onBack={vi.fn()} />);

      expect(screen.getByRole('img', { name: 'Himeji Castle' })).toHaveAttribute(
        'src',
        'https://upload.wikimedia.org/himeji.jpg',
      );
      expect(screen.getByRole('link', { name: 'A. Photographer' })).toHaveAttribute(
        'href',
        'https://commons.wikimedia.org/wiki/File:Himeji.jpg',
      );
      expect(screen.getByRole('link', { name: 'CC BY-SA 2.0' })).toBeInTheDocument();
    });

    it('shows nicknames, summary and quick facts', () => {
      render(<CastleDetail castle={withContent} onBack={vi.fn()} />);

      expect(screen.getByText(/White Heron Castle/)).toBeInTheDocument();
      expect(screen.getByText(/A test summary/)).toBeInTheDocument();
      expect(screen.getByText(/1346 by Akamatsu Sadanori/)).toBeInTheDocument();
      expect(screen.getByText('Hilltop castle on a plain (hirayamajiro)')).toBeInTheDocument();
      expect(
        screen.getByText('Original keep · 5 roof tiers · 6 floors inside · 46.4 m tall'),
      ).toBeInTheDocument();
      expect(screen.getByText('UNESCO World Heritage Site')).toBeInTheDocument();
      expect(screen.getByText('National Treasure')).toBeInTheDocument();
    });

    it('shows notes as small remarks', () => {
      render(<CastleDetail castle={withContent} onBack={vi.fn()} />);

      expect(screen.getByText('Some sources give 1333.')).toHaveClass('note');
      expect(screen.getByText('Numbers vary between sources.')).toHaveClass('note');
    });

    it('highlights sieges with attackers, defenders, commanders and outcome', () => {
      render(<CastleDetail castle={withContent} onBack={vi.fn()} />);

      const timeline = screen.getAllByRole('listitem').filter((item) => item.closest('.timeline'));
      const [construction, siege] = timeline;
      expect(construction).not.toHaveClass('timeline__event--conflict');
      expect(siege).toHaveClass('timeline__event--conflict');

      const s = within(siege as HTMLElement);
      expect(s.getByText('February 1877')).toBeInTheDocument();
      expect(s.getByText('Siege')).toBeInTheDocument();
      expect(s.getByText('Satsuma Rebellion')).toBeInTheDocument();
      expect(s.getByText('Attackers').nextElementSibling).toHaveTextContent(
        'Satsuma army — led by Saigō Takamori (14,000)',
      );
      expect(s.getByText('Defenders').nextElementSibling).toHaveTextContent(
        'Imperial garrison — led by Tani Tateki',
      );
      expect(s.getByText('The defenders held the castle')).toBeInTheDocument();
    });

    it('shows the construction period from the timeline', () => {
      render(<CastleDetail castle={withContent} onBack={vi.fn()} />);
      expect(screen.getByText('1601–1609')).toBeInTheDocument();
    });

    it('shows clans and lords, architecture and visiting info', () => {
      render(<CastleDetail castle={withContent} onBack={vi.fn()} />);

      expect(screen.getByText('Ikeda clan')).toBeInTheDocument();
      expect(screen.getByText('1600 – 1617')).toBeInTheDocument();
      expect(screen.getByText('Notable lords: Ikeda Terumasa')).toBeInTheDocument();
      expect(screen.getByText('Maze-like gate system')).toBeInTheDocument();
      expect(screen.getByText('1,000 yen')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'www.example.jp' })).toBeInTheDocument();
      expect(screen.getByText(/Last checked 2026-11-01/)).toBeInTheDocument();
    });

    it('links its sources', () => {
      render(<CastleDetail castle={withContent} onBack={vi.fn()} />);

      expect(screen.getByRole('link', { name: 'Himeji Castle — Wikipedia' })).toHaveAttribute(
        'href',
        'https://en.wikipedia.org/wiki/Himeji_Castle',
      );
    });
  });

  it('sets the page title while open', () => {
    const { unmount } = render(<CastleDetail castle={withoutContent} onBack={vi.fn()} />);
    expect(document.title).toBe('Himeji Castle — Castles of Japan');
    unmount();
    expect(document.title).not.toBe('Himeji Castle — Castles of Japan');
  });
});
