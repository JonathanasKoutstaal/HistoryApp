import type { LatLngBoundsExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, useMapEvents } from 'react-leaflet';
import type { Castle, CastleId } from '../data/schema.ts';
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

interface CastleMapProps {
  castles: readonly Castle[];
  selectedId: CastleId | undefined;
  onSelect: (id: CastleId | undefined) => void;
}

/** Tapping the map itself (not a marker) clears the selection. */
function DeselectOnMapClick({ onDeselect }: { onDeselect: () => void }) {
  useMapEvents({ click: onDeselect });
  return null;
}

export function CastleMap({ castles, selectedId, onSelect }: CastleMapProps) {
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
    </MapContainer>
  );
}
