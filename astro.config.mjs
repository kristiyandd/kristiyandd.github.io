// @ts-check
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig, fontProviders } from 'astro/config';

const google = fontProviders.google();

export default defineConfig({
  site: 'https://kristiyandd.github.io',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [react(), sitemap()],
  fonts: [
    {
      provider: google,
      name: 'Space Grotesk',
      cssVariable: '--astro-display',
      weights: ['500', '600', '700'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: google,
      name: 'Inter',
      cssVariable: '--astro-body',
      weights: ['400', '500', '600'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: google,
      name: 'JetBrains Mono',
      cssVariable: '--astro-mono',
      weights: ['400', '500'],
      fallbacks: ['monospace'],
    },
    {
      provider: google,
      name: 'Instrument Serif',
      cssVariable: '--astro-serif',
      weights: ['400'],
      styles: ['italic'],
      fallbacks: ['serif'],
    },
  ],
  vite: { plugins: [tailwindcss(), babel({ presets: [reactCompilerPreset()] })] },
});
