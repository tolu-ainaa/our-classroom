import { expect, test } from 'vitest';
import { RESTING, TOP, isResting, move, push } from './bounce.ts';
import type { Ball } from './bounce.ts';

/** The ball's height at each step, until it stops. */
function bounce(ball: Ball, step: number): number[] {
  const heights: number[] = [];
  for (let now = ball; !isResting(now) && heights.length < 10_000; now = move(now, step)) heights.push(now.height);
  return heights;
}

test('a ball on the floor stays there until it is pushed', () => {
  expect(move(RESTING, 1)).toEqual(RESTING);
});

test('it goes up to the top, never through the floor, and stops by itself within 5 seconds', () => {
  const heights = bounce(push(RESTING), 0.01);
  expect(Math.max(...heights)).toBeCloseTo(TOP, 2);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(0);
  expect(heights.length * 0.01).toBeGreaterThan(2);
  expect(heights.length * 0.01).toBeLessThan(5);
});

test('pushing again and again never sends it higher', () => {
  let ball = RESTING;
  let highest = 0;
  for (let i = 0; i < 400; i++) {
    if (i % 7 === 0) ball = push(ball);
    ball = move(ball, 0.02);
    highest = Math.max(highest, ball.height);
  }
  expect(highest).toBeLessThanOrEqual(TOP + 1e-9);
});

test('a slow device sees the same bounce as a fast one', () => {
  let fast = push(RESTING);
  for (let i = 0; i < 200; i++) fast = move(fast, 0.01);
  const slow = move(push(RESTING), 2);
  expect(fast.height).toBeCloseTo(slow.height, 6);
});
