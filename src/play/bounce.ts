/** A ball above the floor, in metres, and how fast it is going up, in metres a second. */
export type Ball = { height: number; speed: number };

export const RESTING: Ball = { height: 0, speed: 0 };

/** How high a push sends the ball. It is always the same, so the ball never does anything surprising. */
export const TOP = 1.2;

const GRAVITY = 5; // about half the real thing, so the ball is slow enough to follow
const SPRING = 0.68; // how much speed is left after each bounce
const SLOWEST = 0.45; // a bounce slower than this is too small to see

/** Sends the ball up to the top from wherever it is now. */
export function push({ height }: Ball): Ball {
  return { height, speed: Math.sqrt(2 * GRAVITY * Math.max(TOP - height, 0)) };
}

export const isResting = ({ height, speed }: Ball) => height === 0 && speed === 0;

/** Where the ball is a little later. It is worked out exactly, so a slow device sees the same bounce. */
export function move(ball: Ball, seconds: number): Ball {
  let { height, speed } = ball;
  let left = seconds;
  while (left > 0 && !(height === 0 && speed === 0)) {
    const landing = (speed + Math.sqrt(speed * speed + 2 * GRAVITY * height)) / GRAVITY;
    if (landing > left) {
      return { height: height + speed * left - (GRAVITY * left * left) / 2, speed: speed - GRAVITY * left };
    }
    left -= landing;
    speed = (GRAVITY * landing - speed) * SPRING;
    height = 0;
    if (speed < SLOWEST) return RESTING;
  }
  return { height, speed };
}
