import { Marker } from 'react-leaflet';
import type { Castle, CastleId } from '../data/schema.ts';
import { castleIcon } from './castleIcon.ts';

interface CastleMarkersProps {
  castles: readonly Castle[];
  selectedId: CastleId | undefined;
  onSelect: (id: CastleId) => void;
}

/** One marker per castle that has a known location; castles without one are skipped. */
export function CastleMarkers({ castles, selectedId, onSelect }: CastleMarkersProps) {
  return castles.map((castle) => {
    const location = castle.base?.location;
    if (!location) return null;
    return (
      <Marker
        key={castle.id}
        position={[location.lat, location.lng]}
        icon={castleIcon(castle.id === selectedId)}
        title={castle.name}
        alt={castle.name}
        eventHandlers={{ click: () => onSelect(castle.id) }}
      />
    );
  });
}
