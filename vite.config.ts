import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

const THEME_COLOUR = '#8c1c13';
const PAPER_COLOUR = '#f7f2e8';
const DAY = 24 * 60 * 60;

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages serves the site from https://<user>.github.io/HistoryApp/;
  // `vite preview` serves the production build at the same path.
  base: command === 'build' || isPreview ? '/HistoryApp/' : '/',
  plugins: [
    react(),
    VitePWA({
      // A new version is installed and activated in the background; the next launch uses it.
      registerType: 'autoUpdate',
      manifest: {
        name: 'Castles of Japan',
        short_name: 'Castles',
        description: 'The 100 Fine Castles of Japan on a map, with their history.',
        lang: 'en',
        theme_color: THEME_COLOUR,
        background_color: PAPER_COLOUR,
        display: 'standalone',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // The app shell. The castle data is bundled into the JavaScript, so it is precached too.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        // The data bundle grows as castles are filled in; don't silently skip it past 2 MiB.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            // OpenStreetMap tiles: keep the ones already viewed so the map works offline.
            urlPattern: ({ url }) => url.hostname === 'tile.openstreetmap.org',
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-tiles',
              expiration: { maxEntries: 1000, maxAgeSeconds: 7 * DAY },
              // Tiles are fetched with CORS, so only cache real 200 responses (opaque
              // responses would count as several MB each against the storage quota).
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            // Castle photos from Wikimedia Commons.
            urlPattern: ({ url }) => url.hostname === 'upload.wikimedia.org',
            handler: 'CacheFirst',
            options: {
              cacheName: 'commons-photos',
              expiration: { maxEntries: 200, maxAgeSeconds: 30 * DAY },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
}));
