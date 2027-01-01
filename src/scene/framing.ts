import { Vector3 } from 'three';
import type { PlaceId } from '../content/places.ts';
import { ROOMS } from '../rooms.ts';
import type { Position, RoomId } from '../rooms.ts';

/** Where the camera stands, the point it looks at, and how much it sees from top to bottom, in degrees. */
export type Shot = { from: Vector3; to: Vector3; angle: number };

/** Parts of the classroom that are extras, not one of the five main places. */
export type Corner = 'calm' | 'art' | 'board' | 'sports' | 'basketball' | 'match';

/** A view somebody can go to: the whole room, the door between the rooms, one of the corners,
 * one place, or the picture on the first page. */
export type Spot = 'welcome' | 'whole' | 'door' | Corner | PlaceId;

/** The `angle` for every view except walking around. */
export const VIEW_ANGLE = 35;

/**
 * As close as the camera can be, looking in one direction, with every corner still on screen.
 * `aspect` is the screen's width divided by its height.
 */
function fit(corners: readonly Position[], direction: Vector3, aspect: number): Shot {
  const forward = direction.clone().normalize();
  const right = forward.clone().cross(new Vector3(0, 1, 0)).normalize();
  const up = right.clone().cross(forward);
  const upright = Math.tan((VIEW_ANGLE * Math.PI) / 360);
  const points = corners.map((corner) => new Vector3(...corner));

  // For each side of the screen: how far back the camera must be for every corner to fit.
  const reach = (side: Vector3, slope: number) =>
    Math.max(...points.map((point) => point.dot(side) / slope - point.dot(forward)));
  const top = reach(up, upright);
  const bottom = reach(up.clone().negate(), upright);
  const east = reach(right, upright * aspect);
  const west = reach(right.clone().negate(), upright * aspect);

  // Slide the view so the spare space is shared fairly between opposite sides.
  const from = forward.clone().multiplyScalar(-Math.max((top + bottom) / 2, (east + west) / 2));
  from.addScaledVector(up, ((top - bottom) / 2) * upright);
  from.addScaledVector(right, ((east - west) / 2) * upright * aspect);

  // Look at the middle of the corners, and step back a little so nothing touches the edge.
  const middle = new Vector3();
  for (const point of points) middle.addScaledVector(point, 1 / points.length);
  const distance = middle.sub(from).dot(forward);
  const to = from.clone().addScaledVector(forward, distance);
  return { from: from.addScaledVector(forward, distance * -0.03), to, angle: VIEW_ANGLE };
}

/**
 * The whole room from the front. A tall phone looks down more steeply, like looking into a box.
 * That makes a wide room look closer to square, so it fills more of the screen.
 */
function wholeRoom(room: RoomId, aspect: number): Shot {
  const { width, height, depth } = ROOMS[room];
  const wide = Math.min(Math.max((aspect - 0.75) / 0.75, 0), 1); // 0 on a tall phone, 1 on a laptop
  const steepest = room === 'classroom' ? 54 : 38; // the sensory room is already close to square
  const tilt = ((steepest + (28 - steepest) * wide) * Math.PI) / 180;

  // The floor and the back wall must fit. The near ends of the side walls may run off the edge.
  const [x, z] = [width / 2 + 0.15, depth / 2 + 0.15]; // the walls have some thickness
  const corners = [-x, x].flatMap((side): Position[] => [
    [side, 0, -z],
    [side, 0, z],
    [side, height, z],
  ]);
  return fit(corners, new Vector3(0, -Math.sin(tilt), Math.cos(tilt)), aspect);
}

const WHITEBOARD = { low: [-1.95, 0.95, 3.4], high: [-0.35, 2.05, 3.47], look: [0, -0.06, 1] } as const;

/** What must fit on screen for each place (a box, lowest corner to highest), and which way to look. */
const CLOSE_UPS: Record<Corner | Exclude<PlaceId, 'sensory-room'>, { low: Position; high: Position; look: Position }> = {
  pegs: { low: [-4, 0.35, 0.9], high: [-3.7, 2.2, 3.1], look: [-1, -0.14, 0.3] },
  table: { low: [-0.9, 0.3, -0.8], high: [0.9, 0.8, 0.8], look: [0.25, -0.62, 1] },
  toilet: { low: [3.9, 0, 1.85], high: [4, 2.25, 3.15], look: [1, -0.1, 0.4] },
  'bubble-tube': { low: [0.76, 0, -1.44], high: [1.64, 2.05, -0.56], look: [0.3, -0.22, 1] },
  art: { low: [2.2, 0, -2.75], high: [4, 1.7, -0.85], look: [0.85, -0.3, 0.45] },
  sports: { low: [-3.7, 0, -3.1], high: [-1.95, 1.95, -1.6], look: [-0.45, -0.26, 0.85] },
  basketball: { low: [-3.45, 0, -3.3], high: [-2.2, 2.4, -1.85], look: [-0.8, -0.2, 0.6] },
  board: WHITEBOARD,
  match: WHITEBOARD, // the same view, with no picture pinned up
  calm: { low: [-0.1, 0, 2.05], high: [1.4, 1.42, 2.7], look: [-0.4, -0.38, 1] },
};

export function shotOf(room: RoomId, spot: Spot, aspect: number): Shot {
  // "Sensory room" is a whole room, so its view is the whole room.
  if (spot === 'whole' || spot === 'sensory-room') return wholeRoom(room, aspect);
  if (spot === 'door') {
    return { from: new Vector3(2.35, 1.6, 0.1), to: new Vector3(2.35, 1.15, 3.5), angle: VIEW_ANGLE };
  }
  // At the front of the room, so it fills the picture to every edge. A narrower picture needs a step back.
  if (spot === 'welcome') {
    return aspect > 1.7
      ? { from: new Vector3(0, 2.25, -4.6), to: new Vector3(0, 0.75, 1), angle: 40 }
      : { from: new Vector3(0, 2.4, -6), to: new Vector3(0, 0.35, 1), angle: 48 };
  }
  const { low, high, look } = CLOSE_UPS[spot];
  const corners = [low[0], high[0]].flatMap((x) =>
    [low[1], high[1]].flatMap((y) => [low[2], high[2]].map((z): Position => [x, y, z])),
  );
  return fit(corners, new Vector3(...look), aspect);
}

/** Part of the way from one view to another: 0 is the first and 1 is the second. */
export function between(a: Shot, b: Shot, amount: number): Shot {
  return {
    from: a.from.clone().lerp(b.from, amount),
    to: a.to.clone().lerp(b.to, amount),
    angle: a.angle + (b.angle - a.angle) * amount,
  };
}
