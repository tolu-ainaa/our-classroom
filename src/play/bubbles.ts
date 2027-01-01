import type { Position } from '../rooms.ts';

/** Red, green and blue light, each from 0 to 1. */
export type Light = readonly [number, number, number];

/** What somebody has asked the bubble tube to do. `colour` is a place in TUBE_COLOURS. */
export type Wanted = { on: boolean; colour: number };

/** What the bubble tube is doing now: how strongly it runs, from 0 to 1, how far its bubbles have risen, and its light. */
export type Tube = { power: number; risen: number; light: Light };

/** Gentle colours, all about as bright as each other. Each press goes on to the next. */
export const TUBE_COLOURS: readonly { name: string; light: Light }[] = [
  { name: 'Blue', light: [0.14, 0.42, 0.85] },
  { name: 'Green', light: [0.14, 0.5, 0.25] },
  { name: 'Yellow', light: [0.72, 0.45, 0.06] },
  { name: 'Orange', light: [0.85, 0.3, 0.06] },
  { name: 'Pink', light: [0.85, 0.24, 0.48] },
  { name: 'Purple', light: [0.46, 0.24, 0.85] },
];

/** The pale water when the tube is off. */
export const OFF: Tube = { power: 0, risen: 0, light: [0.35, 0.72, 0.89] };

const FADE = 0.3; // how far a colour can move in a second, however often somebody presses
const WARM_UP = 0.7; // how much of its full strength it gains or loses in a second
const RISE = 0.17; // metres a second

/** What the tube is doing a little later. Nothing jumps: the bubbles and the colour both change slowly. */
export function run({ power, risen, light }: Tube, wanted: Wanted, seconds: number): Tube {
  const target = wanted.on ? TUBE_COLOURS[wanted.colour]!.light : OFF.light;
  const away = Math.hypot(...target.map((part, i) => part - light[i]!));
  const part = away <= FADE * seconds ? 1 : (FADE * seconds) / away;
  const mix = (i: 0 | 1 | 2) => light[i] + (target[i] - light[i]) * part;
  const change = WARM_UP * seconds;
  const next = wanted.on ? Math.min(power + change, 1) : Math.max(power - change, 0);
  return { power: next, risen: risen + ((power + next) / 2) * RISE * seconds, light: part === 1 ? target : [mix(0), mix(1), mix(2)] };
}

/** True when nothing will change any more, so the room can stop drawing. */
export const isSettled = ({ power, light }: Tube, wanted: Wanted, still: boolean) =>
  light === (wanted.on ? TUBE_COLOURS[wanted.colour]!.light : OFF.light) && (wanted.on ? still && power === 1 : power === 0);

export const BUBBLES = 36;
/** The water: the middle of its foot, how tall it is and how wide, in metres. */
export const WATER = { foot: [1.2, 0.47, -1] as Position, height: 1.48, radius: 0.15 };

/** The middle of the yellow button on the tube's seat. tools/models.test.ts checks this and the water. */
export const YELLOW_BUTTON: Position = [1.2, 0.48, -1.34];

/** Where one bubble is, and its size from the middle to the edge. It grows from nothing at the bottom, and shrinks away at the top. */
export function bubbleAt(number: number, risen: number): { at: Position; size: number } {
  const speed = 0.8 + ((number * 7) % 5) * 0.1; // some are a little faster
  const way = (number / BUBBLES + (risen * speed) / WATER.height) % 1;
  const angle = number * 2.39996 + Math.sin(way * 9 + number) * 0.35; // the golden angle spreads them evenly
  const reach = 0.03 + 0.06 * (((number * 7) % 10) / 10);
  const full = 0.015 + 0.005 * ((number * 3) % 4);
  const size = full * Math.min(way / 0.06, (1 - way) / 0.06, 1);
  const [x, y, z] = WATER.foot;
  return { at: [x + Math.cos(angle) * reach, y + 0.03 + way * (WATER.height - 0.06), z + Math.sin(angle) * reach], size };
}
