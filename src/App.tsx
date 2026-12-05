import { castles } from './data/castles.ts';

const withHistory = castles.filter((castle) => castle.content).length;

export function App() {
  return (
    <main className="app">
      <h1 className="app__title">Castles of Japan</h1>
      <p className="app__subtitle" lang="ja">
        日本100名城
      </p>
      <p className="app__note">
        {castles.length} castles loaded, {withHistory} with history so far. The map arrives in the
        next step.
      </p>
    </main>
  );
}
