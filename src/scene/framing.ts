import { ROOMS } from '../rooms.ts';
import type { Position, RoomId } from '../rooms.ts';

/** Where the camera stands and the point it looks at. */
export type Shot = { from: Position; to: Position };

/** How much the camera sees from top to bottom, in degrees. */
export const VIEW_ANGLE = 35;

const dot = (a: Position, b: Position) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * A view of the whole room from the front, as close as it can be with everything still on
 * screen. `aspect` is the screen's width divided by its height.
 *
 * A tall phone looks down more steeply, like looking into a box. That makes a wide room look
 * closer to square, so it fills more of the screen.
 */
export function wholeRoom(room: RoomId, aspect: number): Shot {
  const { width, height, depth } = ROOMS[room];
  const wide = Math.min(Math.max((aspect - 0.75) / 0.75, 0), 1); // 0 on a tall phone, 1 on a laptop
  const steepest = room === 'classroom' ? 54 : 38; // the sensory room is already close to square
  const tilt = ((steepest + (28 - steepest) * wide) * Math.PI) / 180;

  const forward: Position = [0, -Math.sin(tilt), Math.cos(tilt)];
  const up: Position = [0, Math.cos(tilt), Math.sin(tilt)];

  // The floor and the back wall must fit. The near ends of the side walls may run off the edge.
  const [x, z] = [width / 2 + 0.15, depth / 2 + 0.15]; // the walls have some thickness
  const corners: Position[] = [-x, x].flatMap((side): Position[] => [
    [side, 0, -z],
    [side, 0, z],
    [side, height, z],
  ]);

  // For each corner: how far back the camera must be to see it at the top, bottom and sides.
  const slope = Math.tan((VIEW_ANGLE * Math.PI) / 360);
  const furthest = (distance: (corner: Position) => number) => Math.max(...corners.map(distance));
  const top = furthest((corner) => dot(corner, up) / slope - dot(corner, forward));
  const bottom = furthest((corner) => -dot(corner, up) / slope - dot(corner, forward));
  const sides = furthest((corner) => Math.abs(corner[0]) / (slope * aspect) - dot(corner, forward));

  // Look a little higher or lower, so the space above and below the room is shared fairly.
  const lift = ((top - bottom) / 2) * slope;
  const distance = Math.max((top + bottom) / 2, sides) * 1.03;
  const to: Position = [0, up[1] * lift, up[2] * lift];
  return { from: [0, to[1] - forward[1] * distance, to[2] - forward[2] * distance], to };
}

/** Standing in the classroom, facing the sensory room door. */
export const AT_THE_DOOR: Shot = { from: [2.35, 1.6, 0.1], to: [2.35, 1.15, 3.5] };

/** Part of the way from one view to another: 0 is the first and 1 is the second. */
export function between(a: Shot, b: Shot, amount: number): Shot {
  const mix = (p: Position, q: Position): Position => [
    p[0] + (q[0] - p[0]) * amount,
    p[1] + (q[1] - p[1]) * amount,
    p[2] + (q[2] - p[2]) * amount,
  ];
  return { from: mix(a.from, b.from), to: mix(a.to, b.to) };
}
