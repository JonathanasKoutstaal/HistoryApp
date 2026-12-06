import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';
import { castles } from './data/castles.ts';

vi.mock('react-leaflet', () => import('./test/reactLeafletMock.tsx'));

describe('App', () => {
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
});
