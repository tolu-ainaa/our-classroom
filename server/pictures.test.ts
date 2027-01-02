import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { cleanJpeg, openPictures } from './pictures.ts';

const photo = readFileSync('public/media/pegs.jpg');
const plain = cleanJpeg(photo)!; // ours holds a note about its colours, which goes too
let folder: string;
beforeEach(() => void (folder = mkdtempSync(join(tmpdir(), 'our-classroom-'))));
afterEach(() => rmSync(folder, { recursive: true }));

/** One extra part, such as the one where a phone writes the place a photo was taken. */
function part(kind: number, text: string) {
  const head = Buffer.from([0xff, kind, 0, 0]);
  head.writeUInt16BE(text.length + 2, 2);
  return Buffer.concat([head, Buffer.from(text)]);
}
const withExtras = (...extras: Buffer[]) => Buffer.concat([plain.subarray(0, 2), ...extras, plain.subarray(2)]);

test('a plain photo keeps its picture, and comes out the same a second time', () => {
  expect(photo.length - plain.length).toBeLessThan(700);
  expect(photo.subarray(-50_000).equals(plain.subarray(-50_000))).toBe(true);
  expect(cleanJpeg(plain)?.equals(plain)).toBe(true);
});

test('the location, notes and anything hidden after the end are taken out', () => {
  const fromPhone = Buffer.concat([withExtras(part(0xe1, 'Exif GPS 51.5, -0.1'), part(0xed, 'Name'), part(0xfe, 'A note')), Buffer.from('a hidden video')]);
  expect(cleanJpeg(fromPhone)?.equals(plain)).toBe(true);
});

test.each([
  ['empty', Buffer.alloc(0)],
  ['a PNG', readFileSync('public/symbols/coat.png')],
  ['a web page', Buffer.from('<script>alert(1)</script>')],
  ['only the start of a photo', plain.subarray(0, 2000)],
  ['a start and an end with nothing between', Buffer.from([0xff, 0xd8, 0xff, 0xd9])],
  ['a part that says it is longer than the file', Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 1, 2])],
])('%s is refused', (_name, file) => {
  expect(cleanJpeg(file)).toBeUndefined();
});

test('the same picture is only kept once, and can be read back', () => {
  const pictures = openPictures(folder);
  const address = pictures.add(plain)!;
  expect(address).toMatch(/^\/media\/[0-9a-f]{24}\.jpg$/);
  expect(pictures.add(withExtras(part(0xe1, 'Exif')))).toBe(address);
  expect(readdirSync(join(folder, 'pictures'))).toHaveLength(1);
  expect(pictures.read(address)?.equals(plain)).toBe(true);
});

test.each(['/media/../0001.json', '/media/pegs.jpg', '/media/..%2F0001.json', '/media/000000000000000000000000.jpg'])('%s reads nothing', (address) => {
  writeFileSync(join(folder, '0001.json'), '{}');
  expect(openPictures(folder).read(address)).toBeUndefined();
});

test('a picture that was never saved is deleted after a day, and a saved one is kept', () => {
  const pictures = openPictures(folder);
  const address = pictures.add(plain)!;
  const tomorrow = Date.now() + 25 * 60 * 60 * 1000;
  const isKept = () => existsSync(join(folder, 'pictures', address.slice('/media/'.length)));

  writeFileSync(join(folder, '0001.json'), `{"damaged": "${address}`);
  pictures.tidy(tomorrow);
  expect(isKept()).toBe(true);

  rmSync(join(folder, '0001.json'));
  pictures.tidy();
  expect(isKept()).toBe(true);
  pictures.tidy(tomorrow);
  expect(isKept()).toBe(false);
});
