import type { ReactNode } from 'react';

/** The title bar; `children` (the search) goes on the row below the title. */
export function Header({ children }: { children?: ReactNode }) {
  return (
    <header className="header">
      <div className="header__titles">
        <h1 className="header__title">Castles of Japan</h1>
        <p className="header__subtitle" lang="ja">
          日本100名城
        </p>
      </div>
      {children}
    </header>
  );
}
