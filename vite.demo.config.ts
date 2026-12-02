import { defineConfig } from 'vite';

export default defineConfig({
  root: 'demo',
  base: '/hanny-studio/',
  publicDir: 'static',
  define: { 'import.meta.env.VITE_HANNY_DEMO': JSON.stringify('true') },
  oxc: { jsx: { runtime: 'automatic' } },
  build: { outDir: '../dist/demo', emptyOutDir: true },
});
