import { useCallback, useState } from 'react';
import { CastleSheet } from './components/CastleSheet.tsx';
import { Header } from './components/Header.tsx';
import { castles, getCastle } from './data/castles.ts';
import type { Castle, CastleId } from './data/schema.ts';
import { CastleDetail } from './detail/CastleDetail.tsx';
import { CastleMap, type FlyTarget } from './map/CastleMap.tsx';
import { castleHash } from './routing/route.ts';
import { useHashRoute } from './routing/useHashRoute.ts';
import { CastleSearch } from './search/CastleSearch.tsx';

export function App() {
  const { route, navigate, goToMap } = useHashRoute();
  const [selectedId, setSelectedId] = useState<CastleId>();
  const [flyTarget, setFlyTarget] = useState<FlyTarget>();

  const selected = selectedId === undefined ? undefined : getCastle(selectedId);
  const detailCastle = route.name === 'castle' ? getCastle(route.id) : undefined;

  const closeSheet = useCallback(() => setSelectedId(undefined), []);

  function chooseFromSearch(castle: Castle) {
    const location = castle.base?.location;
    if (location) {
      setSelectedId(castle.id);
      setFlyTarget({ ...location });
    } else {
      navigate(castleHash(castle.id));
    }
  }

  return (
    <div className="app">
      {/* The map stays mounted under the detail page, so it keeps its position. */}
      <div className="app__map-view" inert={detailCastle !== undefined}>
        <Header>
          <CastleSearch castles={castles} onChoose={chooseFromSearch} />
        </Header>
        <main className="app__main">
          <CastleMap
            castles={castles}
            selectedId={selectedId}
            onSelect={setSelectedId}
            flyTarget={flyTarget}
          />
          {selected && !detailCastle && (
            <CastleSheet
              castle={selected}
              onClose={closeSheet}
              onOpenDetails={() => navigate(castleHash(selected.id))}
            />
          )}
        </main>
      </div>
      {detailCastle && (
        <CastleDetail key={detailCastle.id} castle={detailCastle} onBack={goToMap} />
      )}
    </div>
  );
}
