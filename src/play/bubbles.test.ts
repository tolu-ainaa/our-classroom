import { expect, test } from 'vitest';
import { BUBBLES, OFF, TUBE_COLOURS, WATER, bubbleAt, isSettled, run } from './bubbles.ts';
import type { Light, Wanted } from './bubbles.ts';

const STEP = 1 / 60;
const brightness = ([red, green, blue]: Light) => 0.2126 * red + 0.7152 * green + 0.0722 * blue;

/** Runs the tube, asking for something new at each step. */
function play(seconds: number, ask: (time: number) => Wanted) {
  let tube = OFF;
  return Array.from({ length: Math.round(seconds / STEP) }, (_, i) => (tube = run(tube, ask(i * STEP), STEP)));
}

test('does nothing until somebody starts it', () => {
  expect(play(5, () => ({ on: false, colour: 0 })).at(-1)).toEqual(OFF);
});

test('warms up, reaches the chosen colour within 4 seconds, and settles again after a stop', () => {
  for (const colour of TUBE_COLOURS.keys()) {
    const on = play(4, () => ({ on: true, colour })).at(-1)!;
    expect(on.power).toBe(1);
    expect(on.light).toEqual(TUBE_COLOURS[colour]!.light);
    const wanted = { on: false, colour };
    let tube = on;
    for (let i = 0; i < 4 / STEP; i++) tube = run(tube, wanted, STEP);
    expect(isSettled(tube, wanted, false)).toBe(true);
  }
});

test('keeps drawing while bubbles rise, but not for people who want less movement', () => {
  const wanted = { on: true, colour: 2 };
  const tube = play(5, () => wanted).at(-1)!;
  expect(isSettled(tube, wanted, false)).toBe(false);
  expect(isSettled(tube, wanted, true)).toBe(true);
});

// A flash is a change in brightness of a tenth or more, and back again. Three in a second can be dangerous.
test.each([0.05, 0.1, 0.2, 0.35, 0.5, 1])('never flashes, even when pressed every %s seconds', (gap) => {
  const light = play(40, (time) => ({ on: true, colour: Math.floor(time / gap) % TUBE_COLOURS.length })).map(({ light }) => brightness(light));
  const swings: number[] = [];
  let [low, high, going] = [light[0]!, light[0]!, 0];
  light.forEach((now, i) => {
    low = Math.min(low, now);
    high = Math.max(high, now);
    if (going >= 0 && high - now >= 0.1) [going, low] = [-1, now], swings.push(i * STEP);
    else if (going <= 0 && now - low >= 0.1) [going, high] = [1, now], swings.push(i * STEP);
  });
  // Two swings make one flash.
  for (const start of swings) expect(swings.filter((time) => time >= start && time < start + 1).length).toBeLessThan(4);
});

test('the colours are about as bright as each other', () => {
  const all = TUBE_COLOURS.map(({ light }) => brightness(light));
  expect(Math.max(...all) - Math.min(...all)).toBeLessThan(0.2);
});

test('every bubble stays inside the water, and never jumps while it can be seen', () => {
  for (let number = 0; number < BUBBLES; number++) {
    for (let risen = 0; risen < 4; risen += 0.003) {
      const [now, next] = [bubbleAt(number, risen), bubbleAt(number, risen + 0.003)];
      const [x, y, z] = now.at;
      expect(Math.hypot(x - WATER.foot[0], z - WATER.foot[2]) + now.size).toBeLessThan(WATER.radius);
      expect(y - now.size).toBeGreaterThan(WATER.foot[1]);
      expect(y + now.size).toBeLessThan(WATER.foot[1] + WATER.height);
      if (Math.min(now.size, next.size) > 0.003) expect(Math.hypot(...now.at.map((value, axis) => value - next.at[axis]!))).toBeLessThan(0.01);
    }
  }
});
