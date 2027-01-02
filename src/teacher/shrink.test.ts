import { expect, test } from 'vitest';
import { sizeInWords, sizeWithin } from './shrink.ts';

test.each([
  ['a wide photo', 4000, 3000, [1200, 900]],
  ['a tall photo', 3000, 4000, [900, 1200]],
  ['a small photo, which stays as it is', 640, 480, [640, 480]],
  ['a very thin picture, which never disappears', 5000, 1, [1200, 1]],
])('%s', (_name, width, height, size) => {
  expect(sizeWithin(width, height, 1200)).toEqual(size);
});

test('sizes are easy to read', () => {
  expect([4_210_000, 209_600, 12].map(sizeInWords)).toEqual(['4.2 MB', '210 KB', '1 KB']);
});
