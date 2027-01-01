import { describe, expect, test } from 'vitest';
import { BALL_SIZE, HOOP, SPOTS, THROWS, placeAt, secondsOf, throwFrom } from './throw.ts';
import type { Journey } from './throw.ts';

const everyThrow = SPOTS.flatMap((_, spot) => THROWS.map((size) => ({ spot, size, journey: throwFrom(spot, size) })));

/** Every place the ball passes through, 200 times a second. */
const pathOf = (journey: Journey) =>
  Array.from({ length: Math.ceil(secondsOf(journey) * 200) + 1 }, (_, i) => placeAt(journey, i / 200));

const RING = 0.19;
const PIPE = 0.014;

describe.each(everyThrow)('a $size throw from place $spot', ({ spot, size, journey }) => {
  const path = pathOf(journey);

  test('goes through the ring only when it counts as in', () => {
    const through = path.filter(([x, y, z], i) => i > 0 && path[i - 1]![1] > HOOP[1] && y <= HOOP[1] && Math.hypot(x - HOOP[0], z - HOOP[2]) < RING);
    expect(through).toHaveLength(journey.result === 'in' ? 1 : 0);
    expect(journey.result).toBe(THROWS.indexOf(size) === spot ? 'in' : THROWS.indexOf(size) < spot ? 'short' : 'long');
  });

  test('never passes through the ring itself, the board or the floor', () => {
    for (const [x, y, z] of path) {
      const toRing = Math.hypot(Math.hypot(x - HOOP[0], z - HOOP[2]) - RING, y - HOOP[1]);
      expect(toRing).toBeGreaterThan(BALL_SIZE + PIPE);
      expect(z).toBeLessThanOrEqual(-1.86 - BALL_SIZE + 1e-9); // the front of the board
      expect(y).toBeGreaterThanOrEqual(0.142 - 1e-9);
    }
  });

  test('misses the cones', () => {
    for (const [x, y, z] of path) {
      if (y > 0.4) continue;
      for (const [coneX, coneZ] of [[-3.55, -2.9], [-3.1, -3.02], [-2.15, -2.95]] as const) {
        expect(Math.hypot(x - coneX, z - coneZ)).toBeGreaterThan(BALL_SIZE + 0.11);
      }
    }
  });

  test('moves smoothly from start to finish, and stops within 7 seconds', () => {
    expect(path[0]![0]).toBeCloseTo(SPOTS[spot]![0]);
    expect(path[0]![1]).toBeCloseTo(SPOTS[spot]![1]);
    expect(path.at(-1)).toEqual(SPOTS[journey.next]);
    for (let i = 1; i < path.length; i++) {
      expect(Math.hypot(...path[i]!.map((value, axis) => value - path[i - 1]![axis]!))).toBeLessThan(0.03);
    }
    expect(secondsOf(journey)).toBeLessThan(7);
  });
});

test('a miss comes back to the same place, and a basket moves on to the next', () => {
  for (const { spot, journey } of everyThrow) {
    expect(journey.next).toBe(journey.result === 'in' ? (spot + 1) % SPOTS.length : spot);
  }
});
