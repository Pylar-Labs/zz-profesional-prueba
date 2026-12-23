// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

// La pone Vercel en el build, sin "https://". Sin ella (build local) no hay dominio y no se inventa.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  site: host ? `https://${host}` : undefined,
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  }
});