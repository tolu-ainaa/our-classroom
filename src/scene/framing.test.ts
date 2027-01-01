import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { ROOMS, isInsideRoom } from '../rooms.ts';
import type { RoomId } from '../rooms.ts';
import { AT_THE_DOOR, VIEW_ANGLE, between, wholeRoom } from './framing.ts';

const SCREENS = [
  ['tall phone', 0.6],
  ['square', 1],
  ['tablet on its side', 1.33],
  ['laptop', 1.8],
  ['phone on its side', 3],
] as const;

describe.each(Object.keys(ROOMS) as RoomId[])('the %s', (room) => {
  test.each(SCREENS)('fits on a %s, and fills it in one direction', (_name, aspect) => {
    const { width, height, depth } = ROOMS[room];
    const shot = wholeRoom(room, aspect);
    const camera = new PerspectiveCamera(VIEW_ANGLE, aspect, 0.1, 100);
    camera.position.set(...shot.from);
    camera.lookAt(...shot.to);
    camera.updateMatrixWorld();

    const [x, z] = [width / 2, depth / 2];
    const seen = [[-x, 0, -z], [x, 0, -z], [-x, 0, z], [x, 0, z], [-x, height, z], [x, height, z]].map(
      (corner) => new Vector3(...(corner as [number, number, number])).project(camera),
    );
    const edge = (values: number[]) => Math.max(...values.map(Math.abs)); // 1 is the edge of the screen
    const [across, upright] = [edge(seen.map((p) => p.x)), edge(seen.map((p) => p.y))];
    expect(Math.max(across, upright)).toBeLessThanOrEqual(1);
    expect(Math.max(across, upright)).toBeGreaterThan(0.88);
  });
});

test('the door view stands inside the classroom', () => {
  expect(isInsideRoom('classroom', AT_THE_DOOR.from)).toBe(true);
});

test('moving starts at one view and ends at the other', () => {
  const start = wholeRoom('classroom', 1);
  expect(between(start, AT_THE_DOOR, 0)).toEqual(start);
  between(start, AT_THE_DOOR, 1).from.forEach((value, i) => expect(value).toBeCloseTo(AT_THE_DOOR.from[i]!));
});
