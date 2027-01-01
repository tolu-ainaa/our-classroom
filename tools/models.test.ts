import { readFileSync } from 'node:fs';
import { Box3, Mesh, Raycaster, Triangle, Vector3 } from 'three';
import type { Group } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { describe, expect, test } from 'vitest';
import { PLACES } from '../src/content/places.ts';
import type { PlaceId } from '../src/content/places.ts';
import { ROOMS } from '../src/rooms.ts';

// These tests open the finished model with the same loader the app will use.

const file = readFileSync(new URL('../public/models/classroom.glb', import.meta.url));
const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
const { scene: room } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '');
room.updateMatrixWorld(true);

function bounds(name: string): Box3 {
  const object = room.getObjectByName(name);
  if (!object) throw new Error(`The classroom has no object called "${name}".`);
  return new Box3().setFromObject(object);
}

function* trianglesOf(model: Group): Generator<{ name: string; triangle: Triangle }> {
  const meshes: Mesh[] = [];
  model.traverse((object) => void (object instanceof Mesh && meshes.push(object)));
  for (const mesh of meshes) {
    const corners = mesh.geometry.getAttribute('position');
    const order = mesh.geometry.index!;
    const corner = (i: number) =>
      new Vector3().fromBufferAttribute(corners, order.getX(i)).applyMatrix4(mesh.matrixWorld);
    for (let i = 0; i < order.count; i += 3) {
      yield { name: mesh.name, triangle: new Triangle(corner(i), corner(i + 1), corner(i + 2)) };
    }
  }
}

const everything = [...trianglesOf(room)];

describe('the classroom', () => {
  test('is the size in src/rooms.ts, with the floor at zero', () => {
    const { width, depth, height } = ROOMS.classroom;
    const walls = bounds('walls');
    expect(bounds('floor').max.y).toBeCloseTo(0, 2);
    expect(walls.max.y).toBeCloseTo(height, 2);
    expect(walls.min.z).toBeCloseTo(-depth / 2, 2);
    expect(bounds('bookshelf').max.z).toBeCloseTo(depth / 2, 1);
    expect(bounds('pegs-board').min.x).toBeCloseTo(-width / 2, 2);
  });

  // The teacher's positions are rough. The pegs hang on the wall, a little further back than theirs.
  test.each<[PlaceId, string, number]>([
    ['pegs', 'pegs-hooks', 0.9],
    ['table', 'table-top', 0.2],
    ['toilet', 'toilet-door', 0.6],
  ])('has %s where the app expects it', (id, name, near) => {
    const { position } = PLACES.find((place) => place.id === id)!;
    expect(bounds(name).distanceToPoint(new Vector3(...position))).toBeLessThan(near);
  });

  test('has doors wide enough for a wheelchair', () => {
    const size = (name: string) => bounds(name).getSize(new Vector3());
    expect(size('toilet-door').z).toBeGreaterThan(0.95);
    expect(size('sensory-door').x).toBeGreaterThan(0.95);
  });

  // Each path is a few joined-up rectangles on the floor: [x from, x to, z from, z to].
  test.each([
    ['the pegs', [[-1.75, -0.85, -3.4, 3], [-3.1, -0.85, 1.3, 2.2]]],
    ['both doors', [[0.85, 1.75, -3.4, 2.2], [0.85, 2.85, 1.3, 2.2], [1.9, 2.8, 1.3, 3.35], [1.9, 3.85, 2.05, 2.95]]],
    ['the calm corner', [[0.85, 1.75, -3.4, 2.1], [0.2, 1.75, 1.2, 2.1]]],
  ] as const)('leaves a path 0.9 m wide from the front to %s', (_place, path) => {
    const inTheWay = new Set<string>();
    for (const [x0, x1, z0, z1] of path) {
      const space = new Box3(new Vector3(x0, 0.03, z0), new Vector3(x1, 1.8, z1)); // rugs lie below 3 cm
      for (const { name, triangle } of everything) if (space.intersectsTriangle(triangle)) inTheWay.add(name);
    }
    expect([...inTheWay]).toEqual([]);
  });

  test('marks where the app puts the timetable symbols, in reading order', () => {
    const slots = [1, 2, 3, 4, 5].map((number) => {
      const slot = room.getObjectByName(`timetable-slot-${number}`);
      if (!slot) throw new Error(`The classroom has no marker for timetable card ${number}.`);
      return slot.getWorldPosition(new Vector3());
    });
    const board = bounds('timetable-board').expandByScalar(0.05);
    for (const slot of slots) expect(board.containsPoint(slot)).toBe(true);
    const leftToRight = slots.map(({ x }) => x); // the camera looks at the back wall, so left is high x
    expect(leftToRight).toEqual([...leftToRight].sort((a, b) => b - a));
  });

  test('has a loose ball that fits through the hoop, at a height a child can reach', () => {
    const ball = bounds('sports-ball').getSize(new Vector3());
    const ring = bounds('sports-hoop-ring').getSize(new Vector3());
    expect(ball.x).toBeLessThan(ring.x - 0.08);
    expect(room.getObjectByName('hoop-middle')!.getWorldPosition(new Vector3()).y).toBeLessThan(1.6);
  });

  test('has a calm corner that is open at the front, so an adult can always see in', () => {
    const pod = bounds('calm-pod');
    const middle = pod.getCenter(new Vector3());
    const look = new Raycaster(new Vector3(middle.x, 1.2, 0.8), new Vector3(0, -0.35, 1).normalize());
    const seen = look.intersectObject(room, true)[0]!.point;
    expect(seen.z).toBeGreaterThan(pod.min.z + 0.3); // past the opening, and well inside
  });

  test('is light enough for an older iPad', () => {
    expect(everything.length).toBeLessThan(20_000);
    expect(file.byteLength).toBeLessThan(250_000); // under a second on a slow 4G phone
  });
});
