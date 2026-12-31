import { defineConfig } from 'vite';

export default defineConfig({
  // A fixed port of its own, so it never clashes with the other practice tasks.
  server: { port: 5185, strictPort: true },
});
