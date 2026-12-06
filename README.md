# Castles of Japan

An installable web app (PWA) that shows the **100 Fine Castles of Japan** (日本100名城) on a map, with the
history of each castle: when and by whom it was built, the sieges and battles it saw, the clans that held it,
its architecture, photos and visiting info.

> Status: early development. Map, search and castle detail pages work; the data is being filled in.
>
> Live app: https://jonathanaskoutstaal.github.io/HistoryApp/ (deployed from `main` by GitHub Actions)

## Getting started

You need [Node.js](https://nodejs.org/) (the version in `.nvmrc`).

```sh
npm install
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173).

## Scripts

| Command           | What it does                                          |
| ----------------- | ----------------------------------------------------- |
| `npm run dev`     | Start the dev server                                  |
| `npm run build`   | Type-check and build the app to `dist/`               |
| `npm run check`   | Format check, lint, type-check and tests (same as CI) |
| `npm run format`  | Auto-format all files                                 |
| `npm run icons`   | Render `public/icon.svg` to the app icons             |
| `npm run preview` | Serve the production build (with service worker)      |

## Tech

React, TypeScript, Vite, Leaflet, Vitest, ESLint, Prettier and GitHub Actions.
