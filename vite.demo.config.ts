import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const stub = fileURLToPath(new URL('./demo-src/tds.tsx', import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@toss/tds-mobile-ait': stub, '@toss/tds-mobile': stub } },
  build: { outDir: 'demo', assetsInlineLimit: 100_000_000, modulePreload: false },
});
