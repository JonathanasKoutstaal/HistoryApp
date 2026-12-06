import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Castle } from '../data/schema.ts';
import { indexEntry } from '../data/testFixtures.ts';
import { CastleSheet } from './CastleSheet.tsx';

const himeji: Castle = { ...indexEntry(), region: 'kinki' };

describe('CastleSheet', () => {
  it('shows the name, Japanese name, number and prefecture', () => {
    render(<CastleSheet castle={himeji} onClose={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Himeji Castle' })).toBeInTheDocument();
    expect(screen.getByText('姫路城')).toHaveAttribute('lang', 'ja');
    expect(screen.getByText('No. 59 · Hyōgo')).toBeInTheDocument();
  });

  it('is labelled by the castle name and takes focus when opened', () => {
    render(<CastleSheet castle={himeji} onClose={vi.fn()} />);

    expect(screen.getByRole('region', { name: 'Himeji Castle' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Himeji Castle' })).toHaveFocus();
  });

  it('closes with the close button', async () => {
    const onClose = vi.fn();
    render(<CastleSheet castle={himeji} onClose={onClose} />);

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes with the Escape key', async () => {
    const onClose = vi.fn();
    render(<CastleSheet castle={himeji} onClose={onClose} />);

    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledOnce();
  });
});
