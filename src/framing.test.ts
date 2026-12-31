import { expect, test } from 'vitest';
import { distanceToFit } from './framing.ts';

// With a 90 degree view, the camera sees 2 metres of height for every metre of distance.
test('on a tall phone, the width decides', () => {
  expect(distanceToFit(8, 6, 90, 0.5)).toBeCloseTo(8);
});

test('on a wide screen, the height decides', () => {
  expect(distanceToFit(8, 6, 90, 2)).toBeCloseTo(3);
});
