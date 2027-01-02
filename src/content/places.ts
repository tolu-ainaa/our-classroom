import type { Position, RoomId } from '../rooms.ts';

/**
 * The fixed facts about each place. They live in code, away from the words, so that
 * nobody can lose a place or move it into a wall while changing a sentence.
 * The order here is the order pupils always see.
 */
export const PLACES = [
  { id: 'pegs', room: 'classroom', position: [-3, 1.2, 2] },
  { id: 'table', room: 'classroom', position: [0, 0.8, 0] },
  { id: 'toilet', room: 'classroom', position: [3.5, 1, 2.5] },
  { id: 'sensory-room', room: 'sensory', position: [0, 1, 0] },
  { id: 'bubble-tube', room: 'sensory', position: [1.2, 1, -1] },
] as const satisfies readonly { id: string; room: RoomId; position: Position }[];

export type PlaceId = (typeof PLACES)[number]['id'];

/** Not a place with words of its own, but teachers can say whether their classroom has one. */
export const CALM_CORNER = { id: 'calm-corner', name: 'Calm corner' } as const;
