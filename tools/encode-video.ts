import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { root, runBlender } from './blender.ts';

// Run with: npm run video -- path/to/sensory-room.frames
// tools/place-media.html makes that file, which is every frame of the video as a JPEG, one after another.

const FRAMES_A_SECOND = 25;
const POSTER = 2 * FRAMES_A_SECOND; // the frame to show before the video plays
const JOIN = Buffer.from([0xff, 0xd9, 0xff, 0xd8]); // the end of one JPEG and the start of the next

const from = process.argv[2];
if (!from) throw new Error('Which frames? Run: npm run video -- path/to/sensory-room.frames');

const folder = mkdtempSync(join(tmpdir(), 'frames-'));
try {
  const frames = readFileSync(from);
  const nameOf = (number: number) => join(folder, `${String(number).padStart(5, '0')}.jpg`);
  let start = 0;
  let count = 0;
  while (start < frames.length) {
    const join = frames.indexOf(JOIN, start);
    const end = join < 0 ? frames.length : join + 2;
    writeFileSync(nameOf(count++), frames.subarray(start, end));
    start = end;
  }

  const media = `${root}public/media`;
  mkdirSync(media, { recursive: true });
  const to = `${media}/sensory-room.mp4`;
  runBlender('encode_video.py', [folder, to, String(FRAMES_A_SECOND)]);
  copyFileSync(nameOf(POSTER), `${media}/sensory-room.jpg`);
  console.log(`Built public/media/sensory-room.mp4 (${count / FRAMES_A_SECOND} seconds, ${(statSync(to).size / 1024).toFixed(0)} KB)`);
} finally {
  rmSync(folder, { recursive: true });
}
