import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base lets the built site work at any GitHub Pages path,
// for example https://<user>.github.io/<repo>/.
export default defineConfig({
  base: './',
  plugins: [react()],
});
