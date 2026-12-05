import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Castle } from '../data/schema.ts';
import { baseRecord, indexEntry } from '../data/testFixtures.ts';
import { CastleMarkers } from './CastleMarkers.tsx';

vi.mock('react-leaflet', () => import('../test/reactLeafletMock.tsx'));

const himeji: Castle = {
  ...indexEntry(),
  region: 'kinki',
  base: baseRecord(),
};
const odawara: Castle = {
  ...indexEntry({ id: '023-odawara', number: 23, name: 'Odawara Castle', prefecture: 'Kanagawa' }),
  region: 'kanto',
  base: baseRecord({ id: '023-odawara', location: { lat: 35.25, lng: 139.15 } }),
};
/** Not imported from Wikidata yet, so it has no location. */
const osaka: Castle = {
  ...indexEntry({ id: '054-osaka', number: 54, name: 'Osaka Castle', prefecture: 'Osaka' }),
  region: 'kinki',
};

describe('CastleMarkers', () => {
  it('adds a marker only for castles with a location', () => {
    render(
      <CastleMarkers
        castles={[himeji, osaka, odawara]}
        selectedId={undefined}
        onSelect={vi.fn()}
      />,
    );

    const markers = screen.getAllByTestId('marker');
    expect(markers.map((marker) => marker.textContent)).toEqual([
      'Himeji Castle',
      'Odawara Castle',
    ]);
    expect(screen.queryByText('Osaka Castle')).not.toBeInTheDocument();
  });

  it('places each marker at the castle location', () => {
    render(<CastleMarkers castles={[himeji]} selectedId={undefined} onSelect={vi.fn()} />);

    expect(screen.getByTestId('marker')).toHaveAttribute('data-position', '34.839444,134.693611');
  });

  it('reports the castle that was tapped', async () => {
    const onSelect = vi.fn();
    render(
      <CastleMarkers castles={[himeji, odawara]} selectedId={undefined} onSelect={onSelect} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Odawara Castle' }));

    expect(onSelect).toHaveBeenCalledWith('023-odawara');
  });

  it('renders nothing when no castle has a location yet', () => {
    render(<CastleMarkers castles={[osaka]} selectedId={undefined} onSelect={vi.fn()} />);

    expect(screen.queryByTestId('marker')).not.toBeInTheDocument();
  });
});
