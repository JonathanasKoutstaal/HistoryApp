import { useCallback, useState } from 'react';
import { CastleSheet } from './components/CastleSheet.tsx';
import { Header } from './components/Header.tsx';
import { castles, getCastle } from './data/castles.ts';
import type { CastleId } from './data/schema.ts';
import { CastleMap } from './map/CastleMap.tsx';

export function App() {
  const [selectedId, setSelectedId] = useState<CastleId>();
  const selected = selectedId === undefined ? undefined : getCastle(selectedId);
  const closeSheet = useCallback(() => setSelectedId(undefined), []);

  return (
    <div className="app">
      <Header />
      <main className="app__main">
        <CastleMap castles={castles} selectedId={selectedId} onSelect={setSelectedId} />
        {selected && <CastleSheet castle={selected} onClose={closeSheet} />}
      </main>
    </div>
  );
}
