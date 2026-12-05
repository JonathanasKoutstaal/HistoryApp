import { useEffect, useRef } from 'react';
import { formatHistoricalDate } from '../data/formatDate.ts';
import {
  type Architecture,
  type Castle,
  type CastleContent,
  type Holder,
  type Photo,
  REGION_LABELS,
  type Visiting,
} from '../data/schema.ts';
import { CASTLE_TYPE_LABELS, DESIGNATION_LABELS, KEEP_STATUS_LABELS } from './labels.ts';
import { Note } from './Note.tsx';
import { Timeline } from './Timeline.tsx';

interface CastleDetailProps {
  castle: Castle;
  onBack: () => void;
}

function PhotoWithCredit({ photo, name }: { photo: Photo; name: string }) {
  return (
    <figure className="detail__photo">
      {/* CORS lets the service worker cache the photo for offline use. */}
      <img src={photo.url} alt={name} crossOrigin="anonymous" decoding="async" />
      <figcaption className="detail__credit">
        Photo: <a href={photo.sourceUrl}>{photo.author}</a>,{' '}
        {photo.licenseUrl ? <a href={photo.licenseUrl}>{photo.license}</a> : photo.license}, via
        Wikimedia Commons
      </figcaption>
    </figure>
  );
}

function keepDescription(keep: Architecture['keep']): string {
  const parts = [KEEP_STATUS_LABELS[keep.status]];
  if (keep.outerStoreys) parts.push(`${keep.outerStoreys} roof tiers`);
  if (keep.innerFloors) {
    const basement = keep.basementFloors ? ` + ${keep.basementFloors} below ground` : '';
    parts.push(`${keep.innerFloors} floors inside${basement}`);
  }
  if (keep.heightMetres) parts.push(`${keep.heightMetres} m tall`);
  return parts.join(' · ');
}

function QuickFacts({ content }: { content: CastleContent }) {
  const { founded, architecture, designations } = content;
  return (
    <dl className="facts">
      <div className="facts__row">
        <dt>Founded</dt>
        <dd>
          {formatHistoricalDate(founded.date)} by {founded.by}
          <Note>{founded.note}</Note>
        </dd>
      </div>
      <div className="facts__row">
        <dt>Type</dt>
        <dd>{CASTLE_TYPE_LABELS[architecture.castleType]}</dd>
      </div>
      <div className="facts__row">
        <dt>Keep</dt>
        <dd>
          {keepDescription(architecture.keep)}
          <Note>{architecture.keep.note}</Note>
        </dd>
      </div>
      {designations.length > 0 && (
        <div className="facts__row">
          <dt>Designations</dt>
          <dd>
            <ul className="facts__list">
              {designations.map((designation) => (
                <li key={designation}>{DESIGNATION_LABELS[designation]}</li>
              ))}
            </ul>
          </dd>
        </div>
      )}
    </dl>
  );
}

function holderPeriod(holder: Holder): string {
  const from = formatHistoricalDate(holder.from);
  return holder.to ? `${from} – ${formatHistoricalDate(holder.to)}` : `from ${from}`;
}

function Holders({ holders }: { holders: Holder[] }) {
  return (
    <ol className="holders">
      {holders.map((holder, index) => (
        <li key={`${holder.name}-${index}`} className="holders__item">
          <p className="holders__name">
            <strong>{holder.name}</strong>
            {holder.nameJa && (
              <>
                {' '}
                <span lang="ja">{holder.nameJa}</span>
              </>
            )}
          </p>
          <p className="holders__period">{holderPeriod(holder)}</p>
          {holder.notableLords && (
            <p className="holders__lords">Notable lords: {holder.notableLords.join(', ')}</p>
          )}
          <Note>{holder.note}</Note>
        </li>
      ))}
    </ol>
  );
}

function VisitingInfo({ visiting }: { visiting: Visiting }) {
  const rows: [string, string | undefined][] = [
    ['Getting there', visiting.access],
    ['Opening hours', visiting.openingHours],
    ['Admission', visiting.admission],
    ['Best season', visiting.bestSeason],
    ['100 Castles stamp', visiting.stampLocation],
  ];
  return (
    <>
      <dl className="facts">
        {rows.map(([label, value]) =>
          value ? (
            <div className="facts__row" key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ) : null,
        )}
        {visiting.website && (
          <div className="facts__row">
            <dt>Website</dt>
            <dd>
              <a href={visiting.website}>{new URL(visiting.website).hostname}</a>
            </dd>
          </div>
        )}
      </dl>
      <p className="detail__small">
        Last checked {visiting.lastChecked}. Opening hours and fees change; check before you go.
      </p>
    </>
  );
}

function History({ content }: { content: CastleContent }) {
  return (
    <>
      <p className="detail__summary">{content.summary}</p>

      <section className="detail__section" aria-labelledby="facts-heading">
        <h3 id="facts-heading">Quick facts</h3>
        <QuickFacts content={content} />
      </section>

      <section className="detail__section" aria-labelledby="timeline-heading">
        <h3 id="timeline-heading">Timeline</h3>
        <Timeline events={content.events} />
      </section>

      <section className="detail__section" aria-labelledby="holders-heading">
        <h3 id="holders-heading">Clans and lords</h3>
        <Holders holders={content.holders} />
      </section>

      <section className="detail__section" aria-labelledby="architecture-heading">
        <h3 id="architecture-heading">Architecture</h3>
        <ul className="detail__features">
          {content.architecture.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
      </section>

      {content.visiting && (
        <section className="detail__section" aria-labelledby="visiting-heading">
          <h3 id="visiting-heading">Visiting</h3>
          <VisitingInfo visiting={content.visiting} />
        </section>
      )}

      <section className="detail__section" aria-labelledby="sources-heading">
        <h3 id="sources-heading">Sources</h3>
        <ul className="detail__sources">
          {content.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url}>{source.title}</a>{' '}
              <span className="detail__small">(read {source.accessed})</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/** A full-screen page with everything known about one castle. */
export function CastleDetail({ castle, onBack }: CastleDetailProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { content } = castle;
  const photo = castle.base?.photo;

  useEffect(() => {
    headingRef.current?.focus();
    const previousTitle = document.title;
    document.title = `${castle.name} — Castles of Japan`;
    return () => {
      document.title = previousTitle;
    };
  }, [castle.name]);

  return (
    <article className="detail" aria-labelledby="detail-heading">
      <div className="detail__bar">
        <button type="button" className="detail__back" onClick={onBack}>
          <span aria-hidden="true">←</span> Map
        </button>
      </div>

      {photo && <PhotoWithCredit photo={photo} name={castle.name} />}

      <div className="detail__body">
        <header className="detail__header">
          <h2 className="detail__title" id="detail-heading" ref={headingRef} tabIndex={-1}>
            {castle.name}
          </h2>
          <p className="detail__name-ja" lang="ja">
            {castle.nameJa}
          </p>
          {content?.nicknames && (
            <p className="detail__nicknames">
              Also called{' '}
              {content.nicknames.map((nickname, index) => (
                <span key={nickname.ja}>
                  {index > 0 && ', '}
                  <span lang="ja">{nickname.ja}</span> ({nickname.en})
                </span>
              ))}
            </p>
          )}
          <p className="detail__meta">
            No. {castle.number} · {castle.prefecture} · {REGION_LABELS[castle.region]}
          </p>
        </header>

        {content ? (
          <History content={content} />
        ) : (
          <p className="detail__coming-soon">
            The history of {castle.name} is still being researched. It is coming soon.
          </p>
        )}
      </div>
    </article>
  );
}
