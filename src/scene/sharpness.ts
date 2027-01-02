/** How many dots to draw for each point on the screen. More than 2 looks no better and costs a lot. */
const LEVELS = [2, 1.5, 1, 0.75] as const;

const ENOUGH = 12; // pictures to time before deciding
const TOO_SLOW = 40; // ms for each picture. An iPad saving its battery takes 33, which is fine
const PAUSE = 250; // ms. Longer than this isn't one movement

/**
 * Keeps movement smooth on a slow device by drawing fewer dots while the view moves. A view that
 * stands still is always as sharp as it can be.
 */
export function createSharpness(screen: () => number) {
  let level = 0;
  let last = -Infinity;
  let gaps: number[] = [];

  const dots = (at: number) => Math.min(screen(), LEVELS[at]!);

  return {
    still: () => dots(0),
    moving: () => dots(level),
    /** Call at each moving picture, with the time in ms. */
    drew(now: number) {
      const gap = now - last;
      last = now;
      if (gap > PAUSE) return void (gaps = []);
      gaps.push(gap);
      if (gaps.length < ENOUGH) return;
      const middle = gaps.sort((a, b) => a - b)[ENOUGH >> 1]!;
      gaps = [];
      if (middle <= TOO_SLOW) return;
      const fewer = LEVELS.findIndex((_, at) => dots(at) < dots(level));
      if (fewer > 0) level = fewer;
    },
  };
}
