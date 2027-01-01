import type { Position } from '../rooms.ts';

/** The whiteboard's top left and bottom right corners, as seen from the room. tools/models.test.ts checks them. */
export const BOARD_CORNERS: readonly [Position, Position] = [
  [-0.35, 2.05, 3.465],
  [-1.95, 0.95, 3.465],
];
