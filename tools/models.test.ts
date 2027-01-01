import { readFileSync } from 'node:fs';
import { Box3, Mesh, PerspectiveCamera, Raycaster, Triangle, Vector3 } from 'three';
import type { Group } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { describe, expect, test } from 'vitest';
import { BOARD_CORNERS } from '../src/content/whiteboard.ts';
import { WATER, YELLOW_BUTTON } from '../src/play/bubbles.ts';
import { PLACES } from '../src/content/places.ts';
import type { PlaceId } from '../src/content/places.ts';
import { BALL_SIZE, HOOP, SPOTS } from '../src/play/throw.ts';
import type { RoomId } from '../src/rooms.ts';
import { ROOMS } from '../src/rooms.ts';
import type { Corner } from '../src/scene/framing.ts';
import { readFloorPlan } from '../src/scene/floor-plan.ts';
import { VIEW_ANGLE, shotOf } from '../src/scene/framing.ts';
import { isAtDoor, startAt } from '../src/scene/walking.ts';

// These tests open the finished models with the same loader the app will use.

async function open(id: RoomId) {
  const file = readFileSync(new URL(`../public/models/${id}.glb`, import.meta.url));
  const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '');
  scene.updateMatrixWorld(true);
  const find = (name: string) => {
    const object = scene.getObjectByName(name);
    if (!object) throw new Error(`The ${id} model has no object called "${name}".`);
    return object;
  };
  return {
    scene,
    find,
    bytes: file.byteLength,
    triangles: [...trianglesOf(scene)],
    bounds: (name: string) => new Box3().setFromObject(find(name)),
  };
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

type Room = Awaited<ReturnType<typeof open>>;
const classroom = await open('classroom');
const sensory = await open('sensory');

/** What stands in a space above the floor. Rugs lie below 3 cm, so they don't count. */
function inTheWay(room: Room, x0: number, x1: number, z0: number, z1: number): string[] {
  const space = new Box3(new Vector3(x0, 0.03, z0), new Vector3(x1, 1.8, z1));
  return room.triangles.filter(({ triangle }) => space.intersectsTriangle(triangle)).map(({ name }) => name);
}

describe.each([
  ['classroom', classroom, 20_000],
  ['sensory', sensory, 12_000],
] as const)('the %s model', (id, room, mostTriangles) => {
  test('is the size in src/rooms.ts, with the floor at zero', () => {
    const { width, depth, height } = ROOMS[id];
    const walls = room.bounds('walls');
    expect(room.bounds('floor').max.y).toBeCloseTo(0, 2);
    expect(walls.max.y).toBeCloseTo(height, 2);
    expect(walls.min.z).toBeCloseTo(-depth / 2, 2);
    // Just inside each wall there is no wall. Just past it there is.
    const hit = (x: number, z: number) =>
      new Raycaster(new Vector3(0, height - 0.05, 0), new Vector3(x, 0, z)).intersectObject(room.find('walls'))[0]?.distance;
    expect(hit(1, 0)).toBeCloseTo(width / 2, 2);
    expect(hit(-1, 0)).toBeCloseTo(width / 2, 2);
    expect(hit(0, 1)).toBeCloseTo(depth / 2, 2);
  });

  test('is light enough for an older iPad', () => {
    expect(room.triangles.length).toBeLessThan(mostTriangles);
    expect(room.bytes).toBeLessThan(250_000); // under a second on a slow 4G phone
  });
});

describe('the classroom', () => {
  const { bounds } = classroom;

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
    const blocked = path.flatMap(([x0, x1, z0, z1]) => inTheWay(classroom, x0, x1, z0, z1));
    expect([...new Set(blocked)]).toEqual([]);
  });

  test('marks where the app puts the timetable symbols, in reading order', () => {
    const slots = [1, 2, 3, 4, 5].map((number) =>
      classroom.find(`timetable-slot-${number}`).getWorldPosition(new Vector3()),
    );
    const board = bounds('timetable-board').expandByScalar(0.05);
    for (const slot of slots) expect(board.containsPoint(slot)).toBe(true);
    const leftToRight = slots.map(({ x }) => x); // the camera looks at the back wall, so left is high x
    expect(leftToRight).toEqual([...leftToRight].sort((a, b) => b - a));
  });

  test('has a whiteboard where the matching game puts its cards', () => {
    const board = bounds('whiteboard');
    const cards = new Box3().setFromPoints(BOARD_CORNERS.map((corner) => new Vector3(...corner)));
    expect(cards.min.distanceTo(board.min)).toBeLessThan(0.05);
    expect(cards.max.distanceTo(board.max)).toBeLessThan(0.05);
  });

  test('has a loose ball that fits through the hoop, at a height a child can reach', () => {
    const ball = bounds('sports-ball').getSize(new Vector3());
    const ring = bounds('sports-hoop-ring').getSize(new Vector3());
    expect(ball.x).toBeLessThan(ring.x - 0.08);
    const hoop = classroom.find('hoop-middle').getWorldPosition(new Vector3());
    expect(hoop.y).toBeLessThan(1.6);
    expect(hoop.distanceTo(new Vector3(...HOOP))).toBeLessThan(0.01); // the game aims here
    expect(bounds('sports-ball').getCenter(new Vector3()).distanceTo(new Vector3(...SPOTS[0]!))).toBeLessThan(0.01);
    expect(ball.x / 2).toBeCloseTo(BALL_SIZE, 2);
  });

  test('has a calm corner that is open at the front, so an adult can always see in', () => {
    const pod = bounds('calm-pod');
    const middle = pod.getCenter(new Vector3());
    const look = new Raycaster(new Vector3(middle.x, 1.2, 0.8), new Vector3(0, -0.35, 1).normalize());
    const seen = look.intersectObject(classroom.scene, true)[0]!.point;
    expect(seen.z).toBeGreaterThan(pod.min.z + 0.3); // past the opening, and well inside
  });
});

describe('the sensory room', () => {
  const { bounds } = sensory;
  const tube = new Vector3(...PLACES.find(({ id }) => id === 'bubble-tube')!.position);

  test('has the bubble tube where the app expects it', () => {
    expect(bounds('bubble-tube-water').containsPoint(tube)).toBe(true);
  });

  test('keeps every bubble inside the water', () => {
    expect(bounds('bubble-tube-water').containsBox(bounds('bubble-tube-bubbles'))).toBe(true);
  });

  test('has a big button that shows from the front and can be reached from a wheelchair', () => {
    const button = bounds('bubble-tube-button');
    expect(button.getSize(new Vector3()).x).toBeGreaterThan(0.2);
    expect(button.min.y).toBeGreaterThan(0.4);
    expect(button.max.y).toBeLessThan(1.1);
    const middle = button.getCenter(new Vector3());
    const from = new Vector3(0, 1.6, -3.5);
    const first = new Raycaster(from, middle.clone().sub(from).normalize()).intersectObject(sensory.scene, true)[0]!;
    expect(first.object.name).toBe('bubble-tube-button');
  });

  test('leaves a clear 1.5 m square at the front, so a wheelchair can turn round', () => {
    expect(inTheWay(sensory, -0.85, 0.65, -1.6, -0.1)).toEqual([]);
  });

  test('has soft mats low enough to step onto', () => {
    for (const mat of ['mats-mist', 'mats-oat']) expect(bounds(mat).max.y).toBeLessThan(0.1);
  });
});

test('the bubble tube is where the app puts its bubbles and its yellow button', () => {
  const water = sensory.bounds('bubble-tube-water');
  const [x, y, z] = WATER.foot;
  const expected = new Box3(new Vector3(x - WATER.radius, y, z - WATER.radius), new Vector3(x + WATER.radius, y + WATER.height, z + WATER.radius));
  expect(water.min.distanceTo(expected.min)).toBeLessThan(0.02);
  expect(water.max.distanceTo(expected.max)).toBeLessThan(0.02);
  expect(sensory.bounds('bubble-tube-button').getCenter(new Vector3()).distanceTo(new Vector3(...YELLOW_BUTTON))).toBeLessThan(0.02);
});

describe('each close-up', () => {
  test.each<[Corner | PlaceId, Room, string[]]>([
    ['art', classroom, ['art-easel-board', 'art-pot', 'art-table']],
    ['sports', classroom, ['sports-hoop-ring', 'sports-ball', 'sports-crate']],
    ['basketball', classroom, ['sports-hoop-ring', 'sports-ball']],
    ['board', classroom, ['whiteboard']],
    ['match', classroom, ['whiteboard']],
    ['calm', classroom, ['calm-pod', 'calm-beanbag', 'calm-ear-defenders']],
    ['pegs', classroom, ['pegs-board', 'pegs-hooks', 'pegs-bench']],
    ['table', classroom, ['table-top']],
    ['toilet', classroom, ['toilet-door', 'toilet-sign', 'toilet-frame']],
    ['bubble-tube', sensory, ['bubble-tube-water', 'bubble-tube-button', 'bubble-tube-seat']],
  ])('of %s is on screen, with nothing in the way', (place, room, parts) => {
    for (const aspect of [0.7, 1, 1.4, 2]) {
      const { from, to } = shotOf(room === classroom ? 'classroom' : 'sensory', place, aspect);
      const camera = new PerspectiveCamera(VIEW_ANGLE, aspect, 0.1, 100);
      camera.position.copy(from);
      camera.lookAt(to);
      camera.updateMatrixWorld();
      for (const part of parts) {
        const middle = room.bounds(part).getCenter(new Vector3());
        const seen = middle.clone().project(camera); // from -1 to 1 is on screen
        expect(seen.z, `${part} is in front of the camera`).toBeLessThan(1);
        expect(Math.max(Math.abs(seen.x), Math.abs(seen.y)), `${part} at ${aspect}`).toBeLessThan(1);
        // Paint and crayons are joined into one "corners" object for each colour.
        const first = new Raycaster(from, middle.sub(from).normalize()).intersectObject(room.scene, true)[0]!;
        expect(first.object.name, `${part} at ${aspect}`).toMatch(place === 'art' ? /^(art|corners)-/ : new RegExp(`^${{ board: 'whiteboard', match: 'whiteboard', basketball: 'sports' }[place as string] ?? place}`));
      }
    }
  });
});

describe('walking around', () => {
  /** Everywhere somebody can get to on foot, in 10 cm steps. */
  const walkFrom = (id: RoomId, room: Room) => {
    const isFree = readFloorPlan(id, room.scene);
    const { x, z } = startAt(id, 'front');
    const reached: [number, number][] = [[x, z]];
    const seen = new Set([`0,0`]);
    const queue: [number, number][] = [[0, 0]];
    for (const [i, j] of queue) {
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as const) {
        const [toX, toZ] = [x + a / 10, z + b / 10];
        if (seen.has(`${a},${b}`) || !isFree(toX, toZ)) continue;
        seen.add(`${a},${b}`);
        queue.push([a, b]);
        reached.push([toX, toZ]);
      }
    }
    return { isFree, nearest: (toX: number, toZ: number) => Math.min(...reached.map(([a, b]) => Math.hypot(a - toX, b - toZ))), reached };
  };
  const inClassroom = walkFrom('classroom', classroom);
  const inSensory = walkFrom('sensory', sensory);

  test.each(['front', 'door'] as const)('starts on clear floor at the %s', (entrance) => {
    for (const [id, { isFree }] of [['classroom', inClassroom], ['sensory', inSensory]] as const) {
      const { x, z } = startAt(id, entrance);
      expect(isFree(x, z), id).toBe(true);
    }
  });

  test.each([
    ['pegs-bench', 0.5],
    ['toilet-door', 0.5],
    ['table-top', 0.5],
    ['calm-pod', 0.6],
    ['whiteboard', 0.7],
    ['art-table', 0.5],
    ['hoop-middle', 0.8],
  ])('reaches the %s in the classroom', (name, near) => {
    const box = classroom.bounds(name);
    const spot = box.isEmpty() ? classroom.find(name).getWorldPosition(new Vector3()) : undefined;
    const away = spot
      ? inClassroom.nearest(spot.x, spot.z)
      : Math.min(...inClassroom.reached.map(([x, z]) => box.distanceToPoint(new Vector3(x, box.min.y, z))));
    expect(away).toBeLessThan(near);
  });

  test('reaches both doors, and the bubble tube', () => {
    for (const [id, { reached }] of [['classroom', inClassroom], ['sensory', inSensory]] as const) {
      expect(reached.some(([x, z]) => isAtDoor(id, { x, z, facing: 0, tilt: 0 })), id).toBe(true);
    }
    const button = sensory.bounds('bubble-tube-button').getCenter(new Vector3());
    expect(inSensory.nearest(button.x, button.z)).toBeLessThan(0.7);
  });

  test('never goes through the furniture or out of the room', () => {
    for (const [name, room, { isFree }] of [
      ['table-top', classroom, inClassroom],
      ['bubble-tube-water', sensory, inSensory],
    ] as const) {
      const { x, z } = room.bounds(name).getCenter(new Vector3());
      expect(isFree(x, z), name).toBe(false);
    }
    for (const [x, z] of [[0, -3.5], [0, 3.5], [4, 0], [-4, 0], [9, 9]] as const) expect(inClassroom.isFree(x, z)).toBe(false);
  });
});
