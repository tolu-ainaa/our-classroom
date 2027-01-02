import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createApp, openClassroom } from './app.ts';
import { loadSite } from './site.ts';

const folder = fileURLToPath(new URL('../dist', import.meta.url));
const port = Number(process.env.PORT ?? 5185);
const share = process.argv.includes('--host'); // the same word Vite uses

if (!existsSync(`${folder}/index.html`)) stop('Run "npm run build" first. There is no finished site to show yet.');

const classroom = openClassroom();
const { number, savedAt } = classroom.store.latest();

const server = createApp(loadSite(folder), classroom);
server.on('error', (error: NodeJS.ErrnoException) => {
  stop(error.code === 'EADDRINUSE' ? `Port ${port} is busy. Our Classroom may already be running, perhaps with "npm run dev".` : error.message);
});
server.listen(port, share ? undefined : 'localhost', () => {
  console.log(`Our Classroom is running at http://localhost:${port}`);
  if (share) {
    for (const { address, family, internal } of Object.values(networkInterfaces()).flatMap((list) => list ?? [])) {
      if (family === 'IPv4' && !internal) console.log(`On phones and tablets on the same Wi-Fi: http://${address}:${port}`);
    }
  }
  console.log(savedAt ? `Showing saved version ${number}, from ${new Date(savedAt).toLocaleString('en-GB')}.` : 'Nothing has been saved yet, so these are the first words.');
});

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}
