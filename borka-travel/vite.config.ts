import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { amadeusApiPlugin } from './server/vitePlugin';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load every env var (no VITE_ prefix filter) so the Amadeus credentials
  // are available to the dev-server middleware but stay out of the browser bundle.
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), amadeusApiPlugin(env)],
  };
});
