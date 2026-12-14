import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Bygger til ../beta slik at GitHub Pages serverer den nye versjonen på /Familiedagbok/beta/
// ved siden av den gamle appen. Relativ base gjør at stien ikke er avhengig av store/små bokstaver.
export default defineConfig({
  base: './',
  plugins: [svelte()],
  build: {
    outDir: '../beta',
    emptyOutDir: true,
    target: 'es2020',
    chunkSizeWarningLimit: 900
  }
});
