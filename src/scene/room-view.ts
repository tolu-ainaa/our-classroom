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
  WebGLRenderer,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { RoomId } from '../rooms.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import type { SymbolId } from '../symbols/symbols.ts';
import { AT_THE_DOOR, VIEW_ANGLE, between, wholeRoom } from './framing.ts';

const WALK_MS = 2200;
const FADE_MS = 400; // matches .stage canvas in look.css

/** An example day for the picture timetable, read from left to right. */
const TIMETABLE: readonly SymbolId[] = ['coat', 'draw', 'lunch', 'play', 'home'];

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/**
 * Draws one room at a time and moves between them. It only draws when something changes, so a
 * still room uses no battery.
 */
export function createRoomView(canvas: HTMLCanvasElement, wantsLessMovement: () => boolean) {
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
  let nearDoor = 0; // 0 sees the whole room, 1 stands at the door between the rooms
  let latest = 0; // goes up with every new request, so an older one knows to give up

  const draw = () => {
    if (!current) return;
    const whole = wholeRoom(current, camera.aspect);
    const { from, to } = current === 'classroom' ? between(whole, AT_THE_DOOR, nearDoor) : whole;
    camera.position.set(...from);
    camera.lookAt(...to);
    renderer.render(scene, camera);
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

  /** Walks towards the door (1) or back to see the whole room (0), starting and stopping gently. */
  const walk = (target: 0 | 1, isLatest: () => boolean) =>
    new Promise<void>((done) => {
      const start = nearDoor;
      const time = WALK_MS * Math.abs(target - start);
      let began: number | undefined;
      const step = (now: number) => {
        if (!isLatest()) return done();
        began ??= now;
        const part = time ? Math.min((now - began) / time, 1) : 1;
        nearDoor = start + (target - start) * part * part * (3 - 2 * part);
        draw();
        if (part < 1) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });

  return {
    /** Goes to a room. The two rooms join at the purple door, so that is where the view changes. */
    async go(room: RoomId): Promise<void> {
      const request = ++latest;
      const isLatest = () => request === latest;
      const from = current;
      const still = wantsLessMovement();
      const loading = load(room);

      if (from === room) {
        void fade(true);
        if (still) nearDoor = 0;
        return walk(0, isLatest);
      }

      if (from === 'classroom' && !still) await walk(1, isLatest);
      if (!isLatest()) return;
      if (from) await fade(false);
      const next = await loading;
      if (!isLatest()) return;

      if (model) scene.remove(model);
      model = next;
      scene.add(model);
      current = room;
      nearDoor = from === 'sensory' && !still ? 1 : 0;
      // The sensory room is dimmer, so its own lights show.
      sky.intensity = room === 'sensory' ? 2.5 : 2.6;
      sky.groundColor.set(room === 'sensory' ? '#dcd8f5' : '#f0e8dc'); // light bouncing up off the floor
      sun.intensity = room === 'sensory' ? 0.6 : 1.1;
      renderer.shadowMap.needsUpdate = true;
      draw();
      await fade(true);
      if (isLatest() && nearDoor) await walk(0, isLatest);

      // Get the other room ready, so the door opens without a wait. If it fails, `go` will try again.
      load(room === 'classroom' ? 'sensory' : 'classroom').catch(() => undefined);
    },

    /** Stops moving when somebody leaves. Next time starts with the whole room. */
    stop() {
      latest++;
      nearDoor = 0;
      draw();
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
