import { defineConfig } from 'vite';
import { contentPlugin } from './tools/content-plugin.ts';

export default defineConfig({
  plugins: [contentPlugin()],
  build: { rolldownOptions: { input: ['index.html', 'symbols.html'] } },
  // A fixed port of its own, so it never clashes with the other practice tasks.
  server: { port: 5185, strictPort: true },
});
