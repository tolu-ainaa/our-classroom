import type { Position } from '../rooms.ts';

/** How hard to throw, from the softest. */
export const THROWS = ['small', 'middle', 'big'] as const;
export type Throw = (typeof THROWS)[number];

/** `short` comes down before the hoop, and `long` bounces off the board behind it. */
export type Result = 'in' | 'short' | 'long';

export const BALL_SIZE = 0.12; // from its middle to its edge, in metres
const REST = 0.142; // how high its middle is when it sits on the mat
export const HOOP: Position = [-3.1, 1.5, -2.1]; // tools/models.test.ts checks this against the model

/** Where the ball waits, from the closest. Each place needs the throw with the same number. */
export const SPOTS: readonly Position[] = [
  [-2.7, REST, -2.65],
  [-2.62, REST, -2.93],
  [-2.55, REST, -3.2],
];

const GRAVITY = 5; // the same slow fall as the bouncing ball
const ROLL = 0.6; // metres a second, on average

/** One part of the ball's journey: through the air by way of `top`, or rolling if there is no top. */
type Leg = { from: Position; to: Position; top?: number; seconds: number };

export type Journey = { result: Result; legs: readonly Leg[]; /** Where the ball ends up, in SPOTS. */ next: number };

const fallTime = (distance: number) => Math.sqrt((2 * distance) / GRAVITY);

const fly = (from: Position, to: Position, top: number): Leg => ({ from, to, top, seconds: fallTime(top - from[1]) + fallTime(top - to[1]) });

const roll = (from: Position, to: Position): Leg => ({ from, to, seconds: Math.hypot(to[0] - from[0], to[2] - from[2]) / ROLL });

/** Part of the way along the floor from one point to another. */
const along = (from: Position, to: Position, part: number): Position => [from[0] + (to[0] - from[0]) * part, REST, from[2] + (to[2] - from[2]) * part];

/** Two little bounces, and then a roll. */
function settle(from: Position, to: Position): Leg[] {
  const [first, second] = [along(from, to, 0.35), along(from, to, 0.55)];
  return [fly(from, first, REST + 0.3), fly(first, second, REST + 0.08), roll(second, to)];
}

/**
 * Works out the whole journey before the ball moves. The same throw from the same place always does
 * the same thing, so it can be learned. A ball that misses comes back to where it was.
 */
export function throwFrom(spot: number, size: Throw): Journey {
  const start = SPOTS[spot]!;
  const extra = THROWS.indexOf(size) - spot; // how much too hard the throw is
  if (extra === 0) {
    const next = (spot + 1) % SPOTS.length;
    const floor: Position = [-3.05, REST, -2.2];
    return { result: 'in', next, legs: [fly(start, HOOP, 2.1 + spot * 0.1), fly(HOOP, floor, HOOP[1]), ...settle(floor, SPOTS[next]!)] };
  }
  if (extra < 0) {
    const landing = along(start, HOOP, extra === -1 ? 0.6 : 0.4);
    return { result: 'short', next: spot, legs: [fly(start, landing, extra === -1 ? 1.2 : 0.9), ...settle(landing, start)] };
  }
  const board: Position = [HOOP[0], HOOP[1] + 0.3, -1.98];
  const landing: Position = [-2.72, REST, -2.92];
  return { result: 'long', next: spot, legs: [fly(start, board, 2.2 + extra * 0.05), fly(board, landing, board[1] + 0.06), ...settle(landing, start)] };
}

export const secondsOf = ({ legs }: Journey) => legs.reduce((total, { seconds }) => total + seconds, 0);

/** Where the ball is, this many seconds after the throw. */
export function placeAt({ legs }: Journey, seconds: number): Position {
  let left = Math.max(seconds, 0);
  for (const { from, to, top, seconds: length } of legs) {
    if (left >= length) {
      left -= length;
      continue;
    }
    const part = left / length;
    const across = top === undefined ? 1 - (1 - part) ** 2 : part; // a rolling ball slows down gently
    const [x, , z] = along(from, to, across);
    return [x, top === undefined ? REST : top - (GRAVITY * (left - fallTime(top - from[1])) ** 2) / 2, z];
  }
  return legs.at(-1)!.to;
}
