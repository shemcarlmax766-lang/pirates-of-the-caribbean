import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 8001,
    strictPort: true,
    // Arena's preview proxy serves the game through a generated host name.
    // Allow that host so Vite does not reject the proxied browser request.
    allowedHosts: true,
    cors: true,
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: true,
    cors: true,
  },
});
