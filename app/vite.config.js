import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Bygger til dist/. deploy.sh kopierer resultatet til roten av repoet, som GitHub Pages serverer.
// Relativ base gjør at stien ikke er avhengig av store/små bokstaver.
export default defineConfig({
  base: './',
  plugins: [svelte()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020',
    chunkSizeWarningLimit: 900
  }
});
