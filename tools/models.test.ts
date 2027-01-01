import { readFileSync } from 'node:fs';
import { Box3, Mesh, Triangle, Vector3 } from 'three';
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

  test.each([
    ['the doors', 0.85],
    ['the pegs', -1.75],
  ])('leaves a clear path 0.9 m wide from the front to %s', (_place, from) => {
    const path = new Box3(new Vector3(from, 0.03, -3.4), new Vector3(from + 0.9, 1.8, 3));
    const inTheWay = everything.filter(({ triangle }) => path.intersectsTriangle(triangle));
    expect([...new Set(inTheWay.map(({ name }) => name))]).toEqual([]);
  });

  test('is light enough for an older iPad', () => {
    expect(everything.length).toBeLessThan(20_000);
    expect(file.byteLength).toBeLessThan(200_000);
  });
});
