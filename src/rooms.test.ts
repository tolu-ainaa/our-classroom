import { expect, test } from 'vitest';
import { isInsideRoom, type Position, type RoomId } from './rooms.ts';

test.each<[string, RoomId, Position]>([
  ['pegs', 'classroom', [-3, 1.2, 2]],
  ['table', 'classroom', [0, 0.8, 0]],
  ['toilet', 'classroom', [3.5, 1, 2.5]],
  ['sensory room', 'sensory', [0, 1, 0]],
  ['bubble tube', 'sensory', [1.2, 1, -1]],
])('the position in the brief for %s fits in its room', (_name, room, position) => {
  expect(isInsideRoom(room, position)).toBe(true);
});

test('a point exactly on a wall counts as inside', () => {
  expect(isInsideRoom('classroom', [4, 1, 3.5])).toBe(true);
});

test.each<[string, Position]>([
  ['past a side wall', [4.1, 1, 0]],
  ['past an end wall', [0, 1, -3.6]],
  ['below the floor', [0, -0.1, 0]],
  ['above the ceiling', [0, 2.9, 0]],
])('a point %s is outside', (_name, position) => {
  expect(isInsideRoom('classroom', position)).toBe(false);
});

test('each room is checked against its own size', () => {
  expect(isInsideRoom('classroom', [3, 1, 0])).toBe(true);
  expect(isInsideRoom('sensory', [3, 1, 0])).toBe(false);
});
