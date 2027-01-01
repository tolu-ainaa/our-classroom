import { expect, test } from 'vitest';
import { PAPER } from '../content/my-picture.ts';
import { ARROWS, movePen } from './pen.ts';

const middle = { x: 200, y: 150 };

test('each arrow key moves the crayon its own way', () => {
  expect(movePen(middle, ['ArrowUp'], 10)).toEqual({ x: 200, y: 140 });
  expect(movePen(middle, ['ArrowDown'], 10)).toEqual({ x: 200, y: 160 });
  expect(movePen(middle, ['ArrowLeft'], 10)).toEqual({ x: 190, y: 150 });
  expect(movePen(middle, ['ArrowRight'], 10)).toEqual({ x: 210, y: 150 });
});

test('two keys go diagonally, and no faster', () => {
  const { x, y } = movePen(middle, ['ArrowRight', 'ArrowDown'], 10);
  expect(x - middle.x).toBeCloseTo(y - middle.y);
  expect(Math.hypot(x - middle.x, y - middle.y)).toBeCloseTo(10);
});

test('opposite keys, other keys and no keys stay still', () => {
  for (const held of [['ArrowLeft', 'ArrowRight'], ['KeyW'], []]) expect(movePen(middle, held, 10)).toEqual(middle);
});

test('the crayon never leaves the paper', () => {
  for (const key of Object.keys(ARROWS)) {
    const { x, y } = movePen(middle, [key], 9999);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThanOrEqual(PAPER.width);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThanOrEqual(PAPER.height);
  }
});
