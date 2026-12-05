# Castles of Japan — project guide for Claude Code

An installable web app (PWA) that shows the **100 Fine Castles of Japan** (日本100名城) on a map, with each
castle's history: construction and builders, sieges and battles, lords and clans, architecture, photos and
visiting info, plus a chronological list of sieges and battles. The main target is an Android phone; the app is
hosted on GitHub Pages.

## Stack

- React 19 + TypeScript (strict) + Vite
- Leaflet + react-leaflet for the map (OpenStreetMap tiles)
- vite-plugin-pwa (Workbox) for the manifest and service worker; GitHub Pages hosting at `/HistoryApp/`
- Vitest + Testing Library for unit/component tests; Playwright for end-to-end tests (added later)
- ESLint (flat config) + Prettier
- GitHub Actions: CI (`.github/workflows/ci.yml`) and Pages deploy on pushes to `main` (`deploy.yml`)
- Node version: see `.nvmrc`

## Commands

| Command           | What it does                                           |
| ----------------- | ------------------------------------------------------ |
| `npm run dev`     | Start the dev server                                   |
| `npm run build`   | Type-check and build to `dist/`                        |
| `npm run check`   | Format check + lint + type-check + tests (same as CI)  |
| `npm run format`  | Auto-format all files with Prettier                    |
| `npm test`        | Run unit tests once (`npm run test:watch` to watch)    |
| `npm run icons`   | Render `public/icon.svg` to the PWA icons in `public/` |
| `npm run preview` | Serve the production build at `/HistoryApp/`           |

Run `npm run check` before every commit; CI runs the same checks and must pass.

## Layout

```
data/
  index.json              the official list of the 100 castles (id, number, names, prefecture)
  base.json               imported from Wikidata/Commons: location, photo + credits
  content/<region>.json   researched history, one file per region
src/
  main.tsx                entry point
  App.tsx                 root component
  index.css               global styles and design tokens (CSS custom properties)
  components/             UI pieces: Header, CastleSheet (card for the tapped castle)
  map/                    CastleMap (Leaflet map, fly-to), CastleMarkers, castleIcon
  detail/                 CastleDetail page, Timeline, display labels for data codes
  search/                 searchCastles (filtering) and the CastleSearch box
  routing/                hash routes (`#/castle/059-himeji`) and useHashRoute
  data/schema.ts          THE DATA CONTRACT: zod schemas + TypeScript types for all data files
  data/buildCastles.ts    validates the three layers and merges them into Castle records
  data/castles.ts         loads the JSON files; exports `castles` and `getCastle(id)`
  data/formatDate.ts      formats a HistoricalDate for display
  test/setup.ts           Vitest setup (jest-dom matchers)
  test/reactLeafletMock.tsx  stand-in for react-leaflet in tests (jsdom cannot draw maps)
public/                   icon.svg (source of all icons) and the generated PNG/ICO icons
```

Tests live next to the code they test as `*.test.ts(x)`.

## Conventions

- **Workflow:** one plan step = one branch = one pull request. Branch names: `feat/…`, `fix/…`, `chore/…`,
  `data/…`. Never commit directly to `main`.
- **Commits:** Conventional Commits style (`feat: add castle detail screen`).
- **Code:** functional React components with named exports; no `any`; keep components small and typed.
- **Styling:** plain CSS with the custom properties in `index.css`; mobile-first.
- **Accessibility:** semantic HTML, labelled controls, sufficient contrast, usable with one thumb.

## Historical data rules

Accuracy matters more than volume.

- Every castle record lists its sources (Wikipedia/Wikidata, official castle or municipal sites, books).
- Never invent dates, names or events. When sources disagree or a date is approximate, say so in the data
  (for example `circa`, or a note) instead of picking one silently.
- Photos come from Wikimedia Commons and must store author, licence and source URL for attribution.
- Visiting info (fees, hours, access) goes out of date: store a `lastChecked` date with it.

## Castle data

`src/data/schema.ts` is the contract between the data and the app; read it before touching either.

- **Ids** are the official number plus a slug: `059-himeji`. They never change.
- **Layers:** `index.json` (who) + `base.json` (where, photo) + `content/<region>.json` (history). A castle
  may lack base or content while the data is being filled in; the app must handle `base`/`content` being
  `undefined`.
- **Regions:** a castle's content goes in the file for its prefecture's region (`PREFECTURE_REGIONS`).
- **Order:** `events` and `holders` are listed oldest first.
- **Sieges and battles** are events of type `siege`/`battle` and must have `conflict` details
  (attackers, defenders, outcome). Other event types must not.
- **Dates** use `HistoricalDate`: Western-calendar year (negative = BC), optional `month`/`day` only when a
  source gives a Western-calendar date, `endYear` for periods, `circa` for approximate years.
- `src/data/castles.test.ts` validates the real data files in CI, so invalid data cannot be merged.
- The three complete examples (`023-odawara`, `059-himeji`, `092-kumamoto`) show the expected depth and style.
