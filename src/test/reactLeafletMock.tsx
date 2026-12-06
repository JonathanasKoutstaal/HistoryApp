/**
 * A stand-in for `react-leaflet` in tests: jsdom has no layout engine, so Leaflet can't
 * really draw a map. Use it with `vi.mock('react-leaflet', () => import('../test/reactLeafletMock.tsx'))`.
 *
 * Each marker becomes a button named after its `title`, so tests can find and tap it.
 */
import type { ReactNode } from 'react';
import { vi } from 'vitest';

interface MarkerMockProps {
  title?: string;
  position: [number, number];
  eventHandlers?: { click?: () => void };
}

export function MapContainer({ children }: { children?: ReactNode }) {
  return <div data-testid="map">{children}</div>;
}

export function TileLayer() {
  return null;
}

export function Marker({ title, position, eventHandlers }: MarkerMockProps) {
  return (
    <button
      type="button"
      data-testid="marker"
      data-position={position.join(',')}
      onClick={() => eventHandlers?.click?.()}
    >
      {title}
    </button>
  );
}

export function useMapEvents() {
  return null;
}

/** The map object returned by `useMap()`; tests can check calls such as `flyTo`. */
export const mockMap = {
  flyTo: vi.fn(),
  getZoom: () => 5,
};

export function useMap() {
  return mockMap;
}
