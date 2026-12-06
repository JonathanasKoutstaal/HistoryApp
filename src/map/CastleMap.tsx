import type { LatLngBoundsExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { Castle, CastleId, Location } from '../data/schema.ts';
import { CastleMarkers } from './CastleMarkers.tsx';

/** From Okinawa in the south-west to the east of Hokkaidō. */
const JAPAN_BOUNDS: LatLngBoundsExpression = [
  [26, 127],
  [45.6, 146],
];
/** How far the map can be panned: Japan plus some sea around it. */
const MAX_BOUNDS: LatLngBoundsExpression = [
  [20, 118],
  [50, 156],
];

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Zoom level to show a single castle and the town around it. */
const CASTLE_ZOOM = 13;

/** Where the map should fly to. A new object (even for the same place) starts a new flight. */
export type FlyTarget = Location;

interface CastleMapProps {
  castles: readonly Castle[];
  selectedId: CastleId | undefined;
  onSelect: (id: CastleId | undefined) => void;
  flyTarget?: FlyTarget | undefined;
}

function FlyTo({ target }: { target: FlyTarget | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), CASTLE_ZOOM), {
      animate: !reduceMotion,
    });
  }, [map, target]);
  return null;
}

/** Tapping the map itself (not a marker) clears the selection. */
function DeselectOnMapClick({ onDeselect }: { onDeselect: () => void }) {
  useMapEvents({ click: onDeselect });
  return null;
}

export function CastleMap({ castles, selectedId, onSelect, flyTarget }: CastleMapProps) {
  return (
    <MapContainer
      className="castle-map"
      bounds={JAPAN_BOUNDS}
      maxBounds={MAX_BOUNDS}
      minZoom={4}
      maxZoom={18}
      zoomSnap={0.5}
    >
      <TileLayer
        url={TILE_URL}
        attribution={TILE_ATTRIBUTION}
        maxZoom={19}
        // CORS lets the service worker cache tiles as normal (non-opaque) responses.
        crossOrigin="anonymous"
      />
      <CastleMarkers castles={castles} selectedId={selectedId} onSelect={onSelect} />
      <DeselectOnMapClick onDeselect={() => onSelect(undefined)} />
      <FlyTo target={flyTarget} />
    </MapContainer>
  );
}
