import { divIcon } from 'leaflet';

/**
 * Markers are plain styled <div>s (see `.castle-marker` in index.css) instead of Leaflet's
 * default PNG pin, whose image paths break when bundled. The 32 px box is the tap target;
 * the visible dot inside it is smaller.
 */
const SIZE = 32;

const icons = {
  normal: divIcon({ className: 'castle-marker', iconSize: [SIZE, SIZE] }),
  selected: divIcon({
    className: 'castle-marker castle-marker--selected',
    iconSize: [SIZE, SIZE],
  }),
};

export function castleIcon(selected: boolean) {
  return selected ? icons.selected : icons.normal;
}
