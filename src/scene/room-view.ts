import {
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Position, RoomId } from '../rooms.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import type { SymbolId } from '../symbols/symbols.ts';
import { VIEW_ANGLE, between, shotOf } from './framing.ts';
import type { Shot, Spot } from './framing.ts';

const WALK_MS = 2200;
const FADE_MS = 400; // matches .stage canvas in stage.css

/** An example day for the picture timetable, read from left to right. */
const TIMETABLE: readonly SymbolId[] = ['coat', 'draw', 'lunch', 'play', 'home'];

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export type RoomViewOptions = {
  wantsLessMovement: () => boolean;
  /** Called after each drawing that is standing still, or with nothing while the view is moving. */
  onStill: (still?: { room: RoomId; spot: Spot }) => void;
};

/**
 * Draws one room at a time and moves between places. It only draws when something changes, so
 * a still room uses no battery.
 */
export function createRoomView(canvas: HTMLCanvasElement, { wantsLessMovement, onStill }: RoomViewOptions) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false; // nothing moves yet, so each room's shadows are drawn once

  const camera = new PerspectiveCamera(VIEW_ANGLE, 1, 0.1, 60);
  const scene = new Scene();
  const sky = new HemisphereLight('#ffffff', '#f0e8dc');
  const sun = new DirectionalLight('#fff6e6');
  sun.position.set(0.6, 10, -6); // almost straight ahead, so neither side wall is in the dark
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 });
  scene.add(sky, sun);

  const loaded = new Map<RoomId, Promise<Group>>();
  let model: Group | undefined;
  let current: RoomId | undefined;
  let latest = 0; // goes up with every new request, so an older one knows to give up
  let asleep = true; // nobody is looking, so the next visit starts from the whole room

  // The camera is at `spot`, or part of the way there from `start`.
  let spot: Spot = 'whole';
  let start: Shot | undefined;
  let amount = 1;

  const shot = (room: RoomId): Shot => {
    const end = shotOf(room, spot, camera.aspect);
    return start ? between(start, end, amount) : end;
  };

  const draw = () => {
    if (!current) return;
    const { from, to } = shot(current);
    camera.position.copy(from);
    camera.lookAt(to);
    renderer.render(scene, camera);
    onStill(start || asleep ? undefined : { room: current, spot });
  };

  const jump = (to: Spot) => {
    spot = to;
    start = undefined;
  };

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return; // hidden
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // more looks no better and costs a lot
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    draw();
  }).observe(canvas);

  /** Loads a room once. A failed load is forgotten, so the next try starts again. */
  const load = (room: RoomId) => {
    let loading = loaded.get(room);
    if (!loading) {
      loading = loadRoom(room);
      loading.catch(() => loaded.delete(room));
      loaded.set(room, loading);
    }
    return loading;
  };

  const fade = (visible: boolean) => {
    canvas.classList.toggle('shown', visible);
    return wait(FADE_MS);
  };

  /** Moves the camera to another spot in this room, starting and stopping gently. */
  const walk = (to: Spot, isLatest: () => boolean) =>
    new Promise<void>((done) => {
      if (!current || (spot === to && !start)) return done();
      const end = shotOf(current, to, camera.aspect);
      start = shot(current); // wherever the camera is now, even part of the way somewhere else
      spot = to;
      amount = 0;
      // Short trips take less time, but never so little that the room rushes past.
      const time = Math.min(WALK_MS, 900 + start.from.distanceTo(end.from) * 200);
      let began: number | undefined;
      const step = (now: number) => {
        if (!isLatest()) return done();
        began ??= now;
        const part = Math.min((now - began) / time, 1);
        amount = part * part * (3 - 2 * part);
        if (part === 1) start = undefined;
        draw();
        if (part < 1) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });

  return {
    /** Goes to a spot in a room. The rooms join at the purple door, so that is where one fades into the other. */
    async go(room: RoomId, to: Spot): Promise<void> {
      const request = ++latest;
      const isLatest = () => request === latest;
      const still = wantsLessMovement();
      const loading = load(room);
      const arriving = asleep; // from the picture board, with no room on screen yet
      asleep = false;

      if (current !== room || arriving) {
        if (!arriving && current === 'classroom' && !still) await walk('door', isLatest);
        if (!isLatest()) return;
        if (!arriving) await fade(false);
        const next = await loading;
        if (!isLatest()) return;

        const throughDoor = !arriving && current === 'sensory' && !still;
        if (model !== next) {
          if (model) scene.remove(model);
          model = next;
          scene.add(model);
          // The sensory room is dimmer, so its own lights show.
          const dim = room === 'sensory';
          sky.intensity = dim ? 2.5 : 2.6;
          sky.groundColor.set(dim ? '#dcd8f5' : '#f0e8dc'); // light bouncing up off the floor
          sun.intensity = dim ? 0.6 : 1.1;
          renderer.shadowMap.needsUpdate = true;
        }
        current = room;
        jump(still ? to : throughDoor ? 'door' : 'whole');
        draw();
        await fade(true);
        if (!isLatest()) return;

        // Get the other room ready, so the door opens without a wait. If it fails, `go` will try again.
        load(room === 'classroom' ? 'sensory' : 'classroom').catch(() => undefined);
      }

      void fade(true);
      if (!still) return walk(to, isLatest);
      jump(to);
      draw();
    },

    /** Stops moving when somebody leaves. The next visit starts with the whole room. */
    sleep() {
      latest++;
      asleep = true;
      canvas.classList.remove('shown');
      jump('whole');
    },

    /** Where a point in the room is on the canvas, from 0 to 1 across and down. */
    find(position: Position): { across: number; down: number } {
      const { x, y } = new Vector3(...position).project(camera);
      return { across: (x + 1) / 2, down: (1 - y) / 2 };
    },
  };
}

async function loadRoom(room: RoomId): Promise<Group> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: model } = await loader.loadAsync(`/models/${room}.glb`);
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.castShadow = !object.material.transparent;
    object.receiveShadow = true;
  });
  if (room === 'classroom') await addSigns(model);
  return model;
}

/** Puts symbols on the blank timetable cards and the toilet door. */
async function addSigns(model: Group): Promise<void> {
  const textures = new TextureLoader();
  const sign = async (slot: string, symbol: SymbolId, size: number, turn: number) => {
    const marker = model.getObjectByName(slot);
    if (!marker) throw new Error(`The classroom model has no marker called "${slot}".`);
    const texture = await textures.loadAsync(symbolUrl(symbol));
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4; // keeps the picture clear from the side
    const picture = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ map: texture, transparent: true }));
    picture.rotation.y = turn;
    marker.add(picture);
  };
  await Promise.all([
    ...TIMETABLE.map((symbol, i) => sign(`timetable-slot-${i + 1}`, symbol, 0.25, Math.PI)), // faces the front
    sign('toilet-sign-slot', 'toilet', 0.32, -Math.PI / 2), // faces across the room
  ]);
}
