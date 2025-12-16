import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'node:path';

export default defineConfig({
  root: 'app',
  plugins: [tailwindcss(), svelte()],
  resolve: {
    alias: {
      '@app': path.resolve(__dirname, 'app/src'),
      '@shared': path.resolve(__dirname, 'shared'),
      $lib: path.resolve("./app/src/lib"),
    } // @server is not used in the browser bundle, so no alias here
  },
  build: {
    outDir: path.resolve(__dirname, 'dist/app'),
    emptyOutDir: true
  }
});
