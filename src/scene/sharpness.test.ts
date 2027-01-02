import { expect, test } from 'vitest';
import { createSharpness } from './sharpness.ts';

/** Draws this many pictures, this many ms apart. */
const play = (sharpness: ReturnType<typeof createSharpness>, pictures: number, gap: number, from = 0) => {
  for (let i = 0; i < pictures; i++) sharpness.drew(from + i * gap);
};

test('a fast device, or one saving its battery, stays sharp', () => {
  const sharpness = createSharpness(() => 2);
  play(sharpness, 100, 17);
  play(sharpness, 100, 33, 10_000);
  expect(sharpness.moving()).toBe(2);
});

test('a slow device draws fewer dots while it moves, but never while it is still', () => {
  const sharpness = createSharpness(() => 3);
  play(sharpness, 14, 60);
  expect(sharpness.moving()).toBe(1.5);
  play(sharpness, 100, 60, 10_000);
  expect(sharpness.moving()).toBe(0.75);
  expect(sharpness.still()).toBe(2);
});

test('a screen with few dots goes straight to the next level that helps', () => {
  const sharpness = createSharpness(() => 1);
  play(sharpness, 14, 60);
  expect(sharpness.moving()).toBe(0.75);
});

test('one slow moment, or a few single drawings, change nothing', () => {
  const sharpness = createSharpness(() => 2);
  play(sharpness, 10, 17);
  sharpness.drew(400);
  play(sharpness, 30, 1000, 1000);
  expect(sharpness.moving()).toBe(2);
});
