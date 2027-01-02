import type { Position, RoomId } from '../rooms.ts';
import type { Spot } from './framing.ts';
import shots from './stills.json' with { type: 'json' };

// Still pictures of every view, for devices that can't show 3D. tools/still-pictures.html takes them.

/**
 * Each view has a few pictures, for windows of different shapes. What matters fits in a window `least` times
 * as wide as it is tall, and the picture goes on to the sides, as far as a window `most` times as wide.
 */
type Shape = { shape: string; least: number; most: number };
const CLOSE_UP: readonly Shape[] = [
  { shape: 'tall', least: 0.6, most: 1.05 },
  { shape: 'wide', least: 1.05, most: 1.85 },
];
const WHOLE_ROOM: readonly Shape[] = [
  { shape: 'tall', least: 0.7, most: 1 },
  { shape: 'square', least: 1, most: 1.4 }, // the room is as big as it can be here too, so its symbols don't overlap
  { shape: 'wide', least: 1.4, most: 2 },
];

export const STILL_HEIGHT = 900;

/** Every view that has a still picture. The matching game uses the whiteboard's. */
export const STILL_VIEWS = [
  ['classroom', 'whole'],
  ['sensory', 'whole'],
  ['classroom', 'pegs'],
  ['classroom', 'table'],
  ['classroom', 'toilet'],
  ['sensory', 'bubble-tube'],
  ['classroom', 'art'],
  ['classroom', 'sports'],
  ['classroom', 'basketball'],
  ['classroom', 'board'],
  ['classroom', 'calm'],
] as const satisfies readonly (readonly [RoomId, Spot])[];

/** The camera for one picture: where it stood, what it looked at, and its angle from top to bottom. */
export type StillShot = { from: Position; to: Position; angle: number };

export type Still = Omit<Shape, 'shape'> & { name: string; isWhole: boolean };

/** The pictures of one view, from the tallest to the widest. */
export function stillsOf(room: RoomId, spot: Spot): Still[] {
  const isWhole = spot === 'whole' || spot === 'sensory-room';
  const view = isWhole ? room : spot === 'match' ? 'board' : spot;
  return (isWhole ? WHOLE_ROOM : CLOSE_UP).map(({ shape, least, most }) => ({ name: `${view}-${shape}`, isWhole, least, most }));
}

/** The best picture for a window this many times as wide as it is tall. */
export function stillFor(room: RoomId, spot: Spot, aspect: number): Still {
  const stills = stillsOf(room, spot);
  return stills.filter(({ least }) => least <= aspect).pop() ?? stills[0]!;
}

/** The pictures with the calm corner in them. Each has another without it, for classrooms that don't have one. */
export const SHOWS_CALM: readonly string[] = ['classroom-tall', 'classroom-square', 'classroom-wide', 'table-tall', 'table-wide', 'board-tall'];

export const stillUrl = ({ name }: Still, hideCalmCorner = false) => `/pictures/${hideCalmCorner && SHOWS_CALM.includes(name) ? 'no-calm' : 'stills'}/${name}.webp`;

/** Where a picture goes in a window, in the window's own units. */
export type Frame = { left: number; top: number; width: number; height: number };

/** Fills the window, without cutting off what matters. A whole room keeps its edges, so its symbols all show. */
export function frameIn({ least, most, isWhole }: Still, width: number, height: number): Frame {
  const aspect = width / height;
  const tall = aspect < least ? width / least : aspect > most && !isWhole ? width / most : height;
  return { left: (width - tall * most) / 2, top: (height - tall) / 2, width: tall * most, height: tall };
}

const minus = (a: Position, b: Position): Position => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Position, b: Position) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Position, b: Position): Position => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Position): Position => {
  const length = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
};

/**
 * Where a point in the room is in a picture, from 0 to 1 across and down, and how much of the picture's
 * height one metre takes up there. three.js does the same sums, but would be a big download without 3D.
 */
export function pointIn({ name, most }: Still, point: Position): { across: number; down: number; metre: number } {
  const { from, to, angle } = (shots as Record<string, unknown>)[name] as StillShot;
  const forward = unit(minus(to, from));
  const right = unit(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const away = minus(point, from);
  const metre = 1 / (2 * dot(away, forward) * Math.tan((angle * Math.PI) / 360));
  return { across: 0.5 + (dot(away, right) * metre) / most, down: 0.5 - dot(away, up) * metre, metre };
}
