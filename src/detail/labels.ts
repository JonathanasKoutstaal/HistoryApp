import type {
  CastleType,
  ConflictOutcome,
  Designation,
  EventType,
  KeepStatus,
} from '../data/schema.ts';

/** Display text for the codes used in the data files. */

export const CASTLE_TYPE_LABELS: Record<CastleType, string> = {
  yamajiro: 'Mountain castle (yamajiro)',
  hirayamajiro: 'Hilltop castle on a plain (hirayamajiro)',
  hirajiro: 'Flatland castle (hirajiro)',
  yakata: 'Fortified residence (yakata)',
  'kodai-sanjo': 'Ancient mountain fortress (kodai sanjō)',
  gusuku: 'Ryukyuan castle (gusuku)',
  chashi: 'Ainu fortification (chashi)',
  'star-fort': 'Western-style star fort',
  'moated-settlement': 'Moated settlement',
};

export const KEEP_STATUS_LABELS: Record<KeepStatus, string> = {
  original: 'Original keep',
  'wooden-reconstruction': 'Wooden reconstruction',
  'concrete-reconstruction': 'Concrete reconstruction',
  mock: 'Mock keep (never existed in this form)',
  lost: 'Keep lost',
  'never-built': 'No keep was ever built',
};

export const DESIGNATION_LABELS: Record<Designation, string> = {
  'unesco-world-heritage': 'UNESCO World Heritage Site',
  'national-treasure': 'National Treasure',
  'important-cultural-property': 'Important Cultural Property',
  'special-historic-site': 'Special Historic Site',
  'historic-site': 'Historic Site',
};

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  construction: 'Construction',
  siege: 'Siege',
  battle: 'Battle',
  'change-of-control': 'Change of control',
  destruction: 'Destruction',
  disaster: 'Disaster',
  reconstruction: 'Reconstruction',
  restoration: 'Restoration',
  designation: 'Designation',
  other: 'Event',
};

export const OUTCOME_LABELS: Record<ConflictOutcome, string> = {
  held: 'The defenders held the castle',
  fell: 'The castle fell',
  surrendered: 'The castle surrendered',
  abandoned: 'The defenders abandoned the castle',
  inconclusive: 'Inconclusive',
};
