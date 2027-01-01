import { expect, test } from 'vitest';
import { STILL, isAtDoor, look, startAt, walk, walkerShot } from './walking.ts';
import type { Steps, Walker } from './walking.ts';

const open = () => true;
const middle: Walker = { x: 0, z: 0, facing: 0, tilt: 0 };
const go = (from: Walker, steps: Partial<Steps>, seconds = 1, isFree: (x: number, z: number) => boolean = open) =>
  walk(from, { ...STILL, ...steps }, seconds, isFree);

// The camera looks at the back wall, so the right-hand side is low x.
test('forward goes the way you face, and sideways goes to your right', () => {
  expect(go(middle, { forward: 1 }).z).toBeGreaterThan(1);
  expect(go(middle, { side: 1 }).x).toBeLessThan(-1);
  const facingRight = { ...middle, facing: -90 };
  expect(go(facingRight, { forward: 1 }).x).toBeLessThan(-1);
  expect(go(facingRight, { side: 1 }).z).toBeLessThan(-1);
});

test('turning right and then walking forward goes right', () => {
  expect(go(go(middle, { turn: 1 }), { forward: 1 }).x).toBeLessThan(-1);
  expect(go(look(middle, 90, 0), { forward: 1 }).x).toBeLessThan(-1);
});

test('going diagonally is no faster', () => {
  const { x, z } = go(middle, { forward: 1, side: 1 });
  expect(Math.hypot(x, z)).toBeCloseTo(go(middle, { forward: 1 }).z);
});

test('a wall stops you, but you can slide along it', () => {
  const wall = (_x: number, z: number) => z < 0.01;
  const after = go(middle, { forward: 1, side: 1 }, 0.1, wall);
  expect(after.z).toBe(0);
  expect(after.x).toBeLessThan(0);
});

test('you can look up and down, but never upside down', () => {
  expect(look(middle, 0, 500).tilt).toBe(35);
  expect(look(middle, 0, -500).tilt).toBe(-35);
});

test('the view points the way you face, and is never too narrow or too wide', () => {
  const { from, to } = walkerShot({ ...middle, facing: 90 }, 1);
  expect(to.x).toBeGreaterThan(from.x + 2);
  for (const aspect of [0.4, 1, 3]) {
    const { angle } = walkerShot(middle, aspect);
    expect(angle).toBeGreaterThanOrEqual(50);
    expect(angle).toBeLessThanOrEqual(75);
  }
});

test('coming through the door puts you beside it', () => {
  expect(isAtDoor('classroom', startAt('classroom', 'door'))).toBe(true);
  expect(isAtDoor('sensory', startAt('sensory', 'door'))).toBe(true);
  expect(isAtDoor('classroom', startAt('classroom', 'front'))).toBe(false);
});
