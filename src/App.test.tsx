import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App.tsx';

describe('App', () => {
  it('shows the app title', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Castles of Japan' })).toBeInTheDocument();
  });

  it('loads all 100 castles', () => {
    render(<App />);
    expect(screen.getByText(/100 castles loaded/)).toBeInTheDocument();
  });
});
