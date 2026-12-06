import { useId, useState } from 'react';
import type { Castle } from '../data/schema.ts';
import { searchCastles } from './searchCastles.ts';

interface CastleSearchProps {
  castles: readonly Castle[];
  onChoose: (castle: Castle) => void;
}

/** A search field with a list of matching castles below it. */
export function CastleSearch({ castles, onChoose }: CastleSearchProps) {
  const [query, setQuery] = useState('');
  const inputId = useId();
  const resultsId = useId();
  const results = searchCastles(castles, query);
  const open = query.trim() !== '';

  function choose(castle: Castle) {
    setQuery('');
    // Closes the on-screen keyboard on phones.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    onChoose(castle);
  }

  return (
    <div className="search" role="search">
      <label className="visually-hidden" htmlFor={inputId}>
        Search castles
      </label>
      <input
        id={inputId}
        className="search__input"
        type="search"
        placeholder="Search castles…"
        autoComplete="off"
        enterKeyHint="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setQuery('');
          if (event.key === 'Enter' && results[0]) choose(results[0]);
        }}
        aria-controls={open ? resultsId : undefined}
      />
      {open && (
        <div className="search__results" id={resultsId}>
          {results.length === 0 ? (
            <p className="search__empty" role="status">
              No castles match “{query.trim()}”.
            </p>
          ) : (
            <ul className="search__list" aria-label="Search results">
              {results.map((castle) => (
                <li key={castle.id}>
                  <button type="button" className="search__result" onClick={() => choose(castle)}>
                    <span className="search__result-name">{castle.name}</span>
                    <span className="search__result-meta">
                      <span lang="ja">{castle.nameJa}</span> · No. {castle.number} ·{' '}
                      {castle.prefecture}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
