import { statSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { ROOMS } from '../src/rooms.ts';
import type { RoomId } from '../src/rooms.ts';
import { root, runBlender } from './blender.ts';
import { compressModel } from './compress-model.ts';

// Run with: npm run models
// Add a room's name to build only that one: npm run models -- sensory
// Add "--preview" to save test pictures in the renders folder as well.

const options = process.argv.slice(2);
const full = `${root}renders/full`; // the models before shrinking, because Blender can't open the small ones
const preview = options.includes('--preview') ? ['--preview', `${root}renders`] : [];

const everyRoom = Object.keys(ROOMS) as RoomId[];
const named = everyRoom.filter((room) => options.includes(room));

try {
  const unknown = options.find((option) => option !== '--preview' && !everyRoom.includes(option as RoomId));
  if (unknown) throw new Error(`There is no room called "${unknown}". The rooms are: ${everyRoom.join(', ')}.`);

  await mkdir(full, { recursive: true });
  await mkdir(`${root}public/models`, { recursive: true });
  for (const room of named.length ? named : everyRoom) {
    const { width, depth, height } = ROOMS[room];
    const size = ['--width', String(width), '--depth', String(depth), '--height', String(height)];
    const from = `${full}/${room}.glb`;
    const to = `${root}public/models/${room}.glb`;
    runBlender(`build_${room}.py`, ['--out', from, ...size, ...preview]);
    await compressModel(from, to);
    const kilobytes = (file: string) => (statSync(file).size / 1024).toFixed(0);
    console.log(`Built public/models/${room}.glb (${kilobytes(to)} KB, was ${kilobytes(from)} KB)`);
  }
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
