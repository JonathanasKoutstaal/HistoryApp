import { formatHistoricalDate } from '../data/formatDate.ts';
import type { CastleEvent, Conflict, Party } from '../data/schema.ts';
import { EVENT_TYPE_LABELS, OUTCOME_LABELS } from './labels.ts';
import { Note } from './Note.tsx';

function PartyList({ label, parties }: { label: string; parties: Party[] }) {
  return (
    <div className="conflict__side">
      <dt>{label}</dt>
      {parties.map((party) => (
        <dd key={party.side}>
          <strong>{party.side}</strong>
          {party.commanders && <> — led by {party.commanders.join(', ')}</>}
          {party.strength && <> ({party.strength})</>}
        </dd>
      ))}
    </div>
  );
}

function ConflictDetails({ conflict }: { conflict: Conflict }) {
  return (
    <dl className="conflict">
      {conflict.war && (
        <div className="conflict__side">
          <dt>War</dt>
          <dd>{conflict.war}</dd>
        </div>
      )}
      <PartyList label="Attackers" parties={conflict.attackers} />
      <PartyList label="Defenders" parties={conflict.defenders} />
      <div className="conflict__side">
        <dt>Outcome</dt>
        <dd className={`conflict__outcome conflict__outcome--${conflict.outcome}`}>
          {OUTCOME_LABELS[conflict.outcome]}
        </dd>
      </div>
    </dl>
  );
}

/** The castle's history, oldest first. Sieges and battles stand out. */
export function Timeline({ events }: { events: CastleEvent[] }) {
  return (
    <ol className="timeline">
      {events.map((event, index) => {
        const isConflict = event.conflict !== undefined;
        return (
          <li
            key={`${event.date.year}-${index}`}
            className={isConflict ? 'timeline__event timeline__event--conflict' : 'timeline__event'}
          >
            <p className="timeline__meta">
              <span className="timeline__date">{formatHistoricalDate(event.date)}</span>
              <span className="timeline__type">{EVENT_TYPE_LABELS[event.type]}</span>
            </p>
            <h4 className="timeline__title">{event.title}</h4>
            <p className="timeline__description">{event.description}</p>
            {event.conflict && <ConflictDetails conflict={event.conflict} />}
            <Note>{event.note}</Note>
          </li>
        );
      })}
    </ol>
  );
}
