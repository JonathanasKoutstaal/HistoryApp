import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

/**
 * Renders public/icon.svg to the PNG and ICO icons the PWA needs (run `npm run icons`).
 * The maskable and Apple icons are filled edge to edge with the theme colour, so that
 * Android's round or squircle masks never show a gap. The castle already sits well inside
 * the maskable "safe zone" (the central 80% circle), so only a little extra padding is needed.
 */
const themeBackground = { background: '#8c1c13' };
const padding = 0.1;

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding, resizeOptions: themeBackground },
    apple: { ...minimal2023Preset.apple, padding, resizeOptions: themeBackground },
  },
  images: ['public/icon.svg'],
});
