import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base` can be overridden for GitHub Pages deployments, e.g. VITE_BASE=/Portfolio/
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE ?? '/',
});
