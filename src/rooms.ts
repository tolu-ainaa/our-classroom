/** A position in metres: x is left to right, y is up, z is back to front. */
export type Position = readonly [x: number, y: number, z: number];

export type RoomSize = { width: number; height: number; depth: number };

/** Each room has its own (0, 0, 0), in the middle of its floor. */
export const ROOMS = {
  classroom: { width: 8, height: 2.8, depth: 7 },
  sensory: { width: 4, height: 2.6, depth: 4 },
} as const satisfies Record<string, RoomSize>;

export type RoomId = keyof typeof ROOMS;

export function isInsideRoom(room: RoomId, [x, y, z]: Position): boolean {
  const { width, height, depth } = ROOMS[room];
  return Math.abs(x) <= width / 2 && y >= 0 && y <= height && Math.abs(z) <= depth / 2;
}
