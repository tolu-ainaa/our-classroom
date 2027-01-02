import { defineConfig } from 'vite';
import { contentPlugin } from './tools/content-plugin.ts';
import { savingPlugin } from './tools/saving-plugin.ts';

export default defineConfig({
  plugins: [contentPlugin(), savingPlugin()],
  build: {
    target: 'safari15', // for school iPads that can't be updated any more, such as the iPad Air 2
    rolldownOptions: { input: ['index.html', 'symbols.html', 'teacher.html'] },
    chunkSizeWarningLimit: 700, // three.js, which is only downloaded when somebody opens a 3D room
  },
  // A fixed port of its own, so it never clashes with the other practice tasks.
  server: { port: 5185, strictPort: true },
});
