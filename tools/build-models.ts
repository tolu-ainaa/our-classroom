import { statSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { ROOMS } from '../src/rooms.ts';
import { root, runBlender } from './blender.ts';
import { compressModel } from './compress-model.ts';

// Run with: npm run models
// Add "-- --preview" to save test pictures in the renders folder as well.

const full = `${root}renders/full`; // the models before shrinking, because Blender can't open the small ones
const preview = process.argv.includes('--preview') ? ['--preview', `${root}renders`] : [];

try {
  await mkdir(full, { recursive: true });
  await mkdir(`${root}public/models`, { recursive: true });
  const { width, depth, height } = ROOMS.classroom;
  const size = ['--width', String(width), '--depth', String(depth), '--height', String(height)];

  const from = `${full}/classroom.glb`;
  const to = `${root}public/models/classroom.glb`;
  runBlender('build_classroom.py', ['--out', from, ...size, ...preview]);
  await compressModel(from, to);
  const kilobytes = (file: string) => (statSync(file).size / 1024).toFixed(0);
  console.log(`Built public/models/classroom.glb (${kilobytes(to)} KB, was ${kilobytes(from)} KB)`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
