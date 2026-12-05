import { useEffect, useRef } from 'react';
import type { Castle } from '../data/schema.ts';

interface CastleSheetProps {
  castle: Castle;
  onClose: () => void;
  onOpenDetails: () => void;
}

/** A small card at the bottom of the screen, within thumb reach, for the selected castle. */
export function CastleSheet({ castle, onClose, onOpenDetails }: CastleSheetProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move focus to the card so keyboard and screen-reader users land on what they opened.
  useEffect(() => {
    headingRef.current?.focus();
  }, [castle.id]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const headingId = `sheet-${castle.id}`;
  return (
    <section className="sheet" aria-labelledby={headingId}>
      <div className="sheet__top">
        <div className="sheet__text">
          <h2 className="sheet__title" id={headingId} ref={headingRef} tabIndex={-1}>
            {castle.name}
          </h2>
          <p className="sheet__name-ja" lang="ja">
            {castle.nameJa}
          </p>
          <p className="sheet__meta">
            No. {castle.number} · {castle.prefecture}
          </p>
        </div>
        <button type="button" className="sheet__close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <button type="button" className="sheet__details" onClick={onOpenDetails}>
        {castle.content ? 'Read its history' : 'More about this castle'}
      </button>
    </section>
  );
}
