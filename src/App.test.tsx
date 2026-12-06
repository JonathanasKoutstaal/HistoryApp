import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';
import { castles } from './data/castles.ts';
import { mockMap } from './test/reactLeafletMock.tsx';

vi.mock('react-leaflet', () => import('./test/reactLeafletMock.tsx'));

function resetUrl() {
  window.history.replaceState(null, '', '/');
}

describe('App', () => {
  beforeEach(resetUrl);
  afterEach(() => {
    resetUrl();
    mockMap.flyTo.mockClear();
  });

  it('shows the app title', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Castles of Japan' })).toBeInTheDocument();
  });

  it('shows a marker for every castle with a location in the real data', () => {
    render(<App />);
    const located = castles.filter((castle) => castle.base?.location).length;
    expect(screen.getAllByTestId('marker')).toHaveLength(located);
  });

  it('opens and closes the castle card when a marker is tapped', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: 'Himeji Castle' }));
    expect(screen.getByRole('region', { name: 'Himeji Castle' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('region', { name: 'Himeji Castle' })).not.toBeInTheDocument();
  });

  it('opens the detail page from the card, with a shareable URL, and goes back', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: 'Himeji Castle' }));
    await userEvent.click(screen.getByRole('button', { name: 'Read its history' }));

    expect(window.location.hash).toBe('#/castle/059-himeji');
    expect(screen.getByRole('article', { name: 'Himeji Castle' })).toBeInTheDocument();

    // jsdom's history.back() is asynchronous; wait for the popstate it fires.
    const backed = new Promise((resolve) =>
      window.addEventListener('popstate', resolve, { once: true }),
    );
    await userEvent.click(screen.getByRole('button', { name: /map/i }));
    await act(() => backed);

    expect(window.location.hash).toBe('');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('opens the detail page straight from a shared link', () => {
    window.history.replaceState(null, '', '/#/castle/092-kumamoto');
    render(<App />);

    expect(screen.getByRole('article', { name: 'Kumamoto Castle' })).toBeInTheDocument();
  });

  it('flies to a castle with a location chosen in the search', async () => {
    render(<App />);

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search castles' }), 'kumamoto');
    await userEvent.click(screen.getByRole('button', { name: /Kumamoto Castle.*No\. 92/ }));

    expect(mockMap.flyTo).toHaveBeenCalledOnce();
    expect(screen.getByRole('region', { name: 'Kumamoto Castle' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('opens the detail page for a castle without a location chosen in the search', async () => {
    const unlocated = castles.find((castle) => !castle.base);
    if (!unlocated) return; // every castle has a location once the import is complete
    render(<App />);

    await userEvent.type(screen.getByRole('searchbox'), unlocated.nameJa);
    await userEvent.click(
      screen.getAllByRole('button', { name: new RegExp(unlocated.nameJa) })[0]!,
    );

    expect(mockMap.flyTo).not.toHaveBeenCalled();
    expect(screen.getByRole('article', { name: unlocated.name })).toBeInTheDocument();
  });
});
