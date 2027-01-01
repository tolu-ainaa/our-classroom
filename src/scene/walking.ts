import { Vector3 } from 'three';
import type { RoomId } from '../rooms.ts';
import type { IsFree } from './floor-plan.ts';
import type { Shot } from './framing.ts';

/** Somebody walking: where they stand and which way they face. Angles are in degrees. */
export type Walker = {
  x: number;
  z: number;
  /** 0 faces the back wall, 90 faces the left wall and -90 the right wall. */
  facing: number;
  /** Above 0 looks up. */
  tilt: number;
};

/** How somebody wants to move. Each part goes from -1 to 1: forward, to the right, and turning right. */
export type Steps = { forward: number; side: number; turn: number };

export const STILL: Steps = { forward: 0, side: 0, turn: 0 };

const SPEED = 1.3; // metres a second, a gentle walk
const TURN_SPEED = 70; // degrees a second
const MOST_TILT = 35; // enough to see the floor and the ceiling, but never upside down
const EYES = 1.2; // about the height of a child's eyes, or a wheelchair user's
const NEAR_DOOR = 1.2;

/** Where walking begins in each room, and the door to the other room. */
const ENTRANCES: Record<RoomId, { front: Walker; door: Walker; doorAt: { x: number; z: number } }> = {
  classroom: {
    front: { x: 0.9, z: -2.9, facing: 0, tilt: -6 },
    door: { x: 2.35, z: 2.8, facing: 180, tilt: -6 }, // just come through the door, facing the room
    doorAt: { x: 2.35, z: 3.5 },
  },
  sensory: {
    front: { x: 0, z: -1.5, facing: 0, tilt: -6 },
    door: { x: 0, z: -1.5, facing: 0, tilt: -6 },
    doorAt: { x: 0, z: -2 },
  },
};

export const startAt = (room: RoomId, entrance: 'front' | 'door'): Walker => ({ ...ENTRANCES[room][entrance] });

export function isAtDoor(room: RoomId, { x, z }: Walker): boolean {
  const { doorAt } = ENTRANCES[room];
  return Math.hypot(x - doorAt.x, z - doorAt.z) < NEAR_DOOR;
}

/** Where somebody is after a short time. If something is in the way, they slide along it. */
export function walk(walker: Walker, steps: Steps, seconds: number, isFree: IsFree): Walker {
  const facing = walker.facing - steps.turn * TURN_SPEED * seconds;
  const angle = (facing * Math.PI) / 180;
  const pace = (SPEED * seconds) / Math.max(Math.hypot(steps.forward, steps.side), 1); // no faster diagonally
  const moveX = (Math.sin(angle) * steps.forward - Math.cos(angle) * steps.side) * pace;
  const moveZ = (Math.cos(angle) * steps.forward + Math.sin(angle) * steps.side) * pace;
  let { x, z } = walker;
  if (isFree(x + moveX, z)) x += moveX;
  if (isFree(x, z + moveZ)) z += moveZ;
  return { ...walker, x, z, facing };
}

/** Turns the head, by degrees to the right and up. */
export function look(walker: Walker, right: number, up: number): Walker {
  const tilt = Math.min(Math.max(walker.tilt + up, -MOST_TILT), MOST_TILT);
  return { ...walker, facing: walker.facing - right, tilt };
}

/** What somebody walking can see. It is wider than the other views, which makes it easier to find the way. */
export function walkerShot({ x, z, facing, tilt }: Walker, aspect: number): Shot {
  const [across, up] = [(facing * Math.PI) / 180, (tilt * Math.PI) / 180];
  const ahead = new Vector3(Math.sin(across) * Math.cos(up), Math.sin(up), Math.cos(across) * Math.cos(up));
  const from = new Vector3(x, EYES, z);
  const upright = (2 * Math.atan(Math.tan((31 * Math.PI) / 180) / aspect) * 180) / Math.PI; // 62 degrees across
  return { from, to: from.clone().addScaledVector(ahead, 3), angle: Math.min(Math.max(upright, 50), 75) };
}
