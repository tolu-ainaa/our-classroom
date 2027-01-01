import { existsSync, readFileSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
import { places } from '../src/content/content.ts';

const supplied = places.flatMap(({ id, media }) => (media?.file ? [{ id, kind: media.kind, file: `public${media.file}` }] : []));
const videos = supplied.filter(({ kind }) => kind === 'video').map(({ file }) => file);

/** How long an MP4 is, in seconds, from its header. */
function secondsOf(file: string): number {
  const video = readFileSync(file);
  const header = video.indexOf('mvhd') + 4;
  return video.readUInt32BE(header + 16) / video.readUInt32BE(header + 12);
}

const timeOf = (text: string) => text.split(':').reduce((total, part) => total * 60 + Number(part), 0);

test('the pegs have a photo and the sensory room has a video', () => {
  expect(supplied.map(({ id, kind }) => [id, kind])).toEqual([['pegs', 'photo'], ['sensory-room', 'video']]);
});

test.each(supplied)('$file is there, and is small enough for a phone', ({ kind, file }) => {
  expect(statSync(file).size).toBeLessThan(kind === 'photo' ? 150_000 : 2_000_000);
});

test.each(videos)('%s has a picture to show first, no sound, and a format older iPads can play', (file) => {
  expect(existsSync(file.replace('.mp4', '.jpg'))).toBe(true);
  const video = readFileSync(file);
  expect(video.includes('avc1')).toBe(true); // H.264
  expect(video.includes('mp4a')).toBe(false);
});

test.each(videos)('%s has captions that are short, in order, and stay long enough to read', (file) => {
  const [title, ...cues] = readFileSync(file.replace('.mp4', '.vtt'), 'utf8').trim().split(/\r?\n\r?\n/);
  expect(title).toBe('WEBVTT');
  expect(cues.length).toBeGreaterThan(0);
  let last = 0;
  for (const cue of cues) {
    const [times, words, ...more] = cue.split(/\r?\n/);
    const [start, end] = times!.split(' --> ').map(timeOf) as [number, number];
    expect(more).toEqual([]);
    expect(start).toBeGreaterThanOrEqual(last);
    expect(end - start, words).toBeGreaterThanOrEqual(Math.max(3, words!.split(' ').length / 2)); // two words a second is slow
    expect(words!.length).toBeLessThanOrEqual(40);
    last = end;
  }
  expect(last).toBeLessThanOrEqual(secondsOf(file));
  expect(last).toBeGreaterThan(secondsOf(file) - 2);
});
