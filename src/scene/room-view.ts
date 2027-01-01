import {
  Box3,
  CanvasTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Wanted } from '../play/bubbles.ts';
import { SPOTS, placeAt, secondsOf, throwFrom } from '../play/throw.ts';
import type { Result, Throw } from '../play/throw.ts';
import { ROOMS } from '../rooms.ts';
import type { Position, RoomId } from '../rooms.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import type { SymbolId } from '../symbols/symbols.ts';
import { makeBall } from './ball.ts';
import { readFloorPlan } from './floor-plan.ts';
import type { IsFree } from './floor-plan.ts';
import { VIEW_ANGLE, between, shotOf } from './framing.ts';
import type { Shot, Spot } from './framing.ts';
import { makeTube } from './tube.ts';
import { STILL, isAtDoor, look, startAt, walk, walkerShot } from './walking.ts';
import type { Steps } from './walking.ts';

/** What the camera shows: a fixed view, or whatever somebody walking around can see. */
export type View = Spot | 'walk';

/** A view that isn't moving by itself. `atDoor` is true when somebody has walked up to the door. */
export type Still = { room: RoomId; spot: View; atDoor: boolean };

type Room = { model: Group; isFree: IsFree };

const TRAVEL_MS = 2200;
const SHOW_WAY_MS = 2500; // how long a throw shows as a still picture, for people who want less movement
const FADE_MS = 400; // matches .stage canvas in stage.css

/** An example day for the picture timetable, read from left to right. */
const TIMETABLE: readonly SymbolId[] = ['coat', 'draw', 'lunch', 'play', 'home'];

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export type RoomViewOptions = {
  wantsLessMovement: () => boolean;
  /** Called after each drawing that is standing still, or with nothing while the view is moving. */
  onStill: (still?: Still) => void;
};

/**
 * Draws one room at a time and moves between places. It only draws when something changes, so
 * a still room uses no battery.
 */
export function createRoomView(canvas: HTMLCanvasElement, { wantsLessMovement, onStill }: RoomViewOptions) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false; // the furniture never moves, so each room's shadows are drawn once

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

  const picture = makePicture();
  const loaded = new Map<RoomId, Promise<Room>>();
  let open: Room | undefined;
  let current: RoomId | undefined;
  let latest = 0; // goes up with every new request, so an older one knows to give up
  let asleep = true; // nobody is looking, so the next visit starts from the whole room

  // The camera is at `spot`, or part of the way there from `start`.
  let spot: View = 'whole';
  let start: Shot | undefined;
  let amount = 1;

  // Somebody walking around: where they are, how they want to move, and how they are moving now.
  let walker = startAt('classroom', 'front');
  let walkerRoom: RoomId | undefined; // the room they were last in
  let wanted = STILL;
  let pace = STILL;
  let walking = false; // true while each step is being drawn

  // The basketball: where it waits, and the throw it is in the middle of.
  let ball: ReturnType<typeof makeBall> | undefined;
  let ballSpot = 0;
  let thrown = 0; // goes up with every throw, and when one is cut short
  let flying = false;

  let tube: ReturnType<typeof makeTube> | undefined;
  let bubbling = false; // true while the bubble tube is being drawn

  const viewOf = (room: RoomId, view: View): Shot =>
    view === 'walk' ? walkerShot(walker, camera.aspect) : shotOf(room, view, camera.aspect);

  const shot = (room: RoomId): Shot => {
    const end = viewOf(room, spot);
    return start ? between(start, end, amount) : end;
  };

  const draw = () => {
    if (!current) return;
    const { from, to, angle } = shot(current);
    camera.fov = angle;
    camera.updateProjectionMatrix();
    camera.position.copy(from);
    camera.lookAt(to);
    picture.show(spot !== 'match'); // the matching game needs an empty board
    renderer.render(scene, camera);
    onStill(start || asleep ? undefined : { room: current, spot, atDoor: spot === 'walk' && isAtDoor(current, walker) });
  };

  const jump = (to: View) => {
    spot = to;
    start = undefined;
  };

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return; // hidden
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // more looks no better and costs a lot
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    draw();
  }).observe(canvas);

  /** Loads a room once. A failed load is forgotten, so the next try starts again. */
  const load = (room: RoomId) => {
    let loading = loaded.get(room);
    if (!loading) {
      loading = loadRoom(room).then((ready) => {
        if (room === 'classroom') {
          hangOnBoard(ready.model, picture.model);
          ball = makeBall(ready.model);
        } else {
          tube = makeTube(ready.model);
        }
        return ready;
      });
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
  const travel = (to: View, isLatest: () => boolean) =>
    new Promise<void>((done) => {
      if (!current || (spot === to && !start)) return done();
      const end = viewOf(current, to);
      start = shot(current); // wherever the camera is now, even part of the way somewhere else
      spot = to;
      amount = 0;
      // Short trips take less time, but never so little that the room rushes past.
      const time = Math.min(TRAVEL_MS, 900 + start.from.distanceTo(end.from) * 200);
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

  /** Puts the ball down at one of its places, cutting short any throw. */
  const putBall = (at: number) => {
    thrown++;
    flying = false;
    ballSpot = at;
    ball?.showWay(undefined);
    ball?.show(SPOTS[at]!);
  };

  /** Draws the bubble tube until it has nothing more to do, or until nobody can see it. */
  const keepBubbling = () => {
    if (bubbling || !tube) return;
    bubbling = true;
    const { step, reset } = tube;
    let last: number | undefined;
    const next = (now: number) => {
      if (current !== 'sensory' || asleep) {
        bubbling = false;
        return reset();
      }
      bubbling = step(Math.min((now - (last ?? now)) / 1000, 0.1), wantsLessMovement());
      last = now;
      draw();
      if (bubbling) requestAnimationFrame(next);
    };
    requestAnimationFrame(next);
  };

  const canWalk = () => spot === 'walk' && !start && !asleep;

  /** Draws each step while somebody walks, and stops drawing when they stop. */
  const keepWalking = () => {
    if (walking || !canWalk()) return;
    walking = true;
    let last = performance.now();
    const step = (now: number) => {
      if (!canWalk() || !current || !open) {
        walking = false;
        pace = STILL;
        return;
      }
      const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.1); // a slow moment never becomes a big jump
      last = now;
      // Speed up and slow down gently, over about a fifth of a second.
      const ease = Math.min(seconds * 10, 1);
      const towards = (from: number, to: number) => (Math.abs(to - from) < 0.02 ? to : from + (to - from) * ease);
      pace = {
        forward: towards(pace.forward, wanted.forward),
        side: towards(pace.side, wanted.side),
        turn: towards(pace.turn, wanted.turn),
      };
      walker = walk(walker, pace, seconds, open.isFree);
      draw();
      walking = [...Object.values(pace), ...Object.values(wanted)].some((part) => part !== 0);
      if (walking) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  return {
    /** Goes to a spot in a room. The rooms join at the purple door, so that is where one fades into the other. */
    async go(room: RoomId, to: View): Promise<void> {
      const request = ++latest;
      const isLatest = () => request === latest;
      const loading = load(room);
      const arriving = asleep; // from the picture board, with no room on screen yet
      const fromCalm = spot === 'calm' && !arriving;
      const still = wantsLessMovement() || to === 'calm' || fromCalm; // the calm corner only ever fades in and out
      asleep = false;
      if (to !== 'bubble-tube') tube?.ask({ on: false, colour: 0 }); // it slows down and stops by itself
      if (to !== 'basketball') putBall(0); // the game starts again at each visit

      // After walking, somebody could be facing any way, so the view fades. Swinging round could make people dizzy.
      const wasWalking = spot === 'walk' && !arriving;
      const stillWalking = wasWalking && to === 'walk' && current === room;
      const changing = current !== room || arriving || (wasWalking && !stillWalking) || to === 'calm' || fromCalm;
      const placeWalker = () => {
        if (to !== 'walk' || stillWalking) return;
        // After a rest, carry on from the same spot.
        if (!(fromCalm && walkerRoom === room)) walker = startAt(room, wasWalking ? 'door' : 'front');
        walkerRoom = room;
      };

      if (changing) {
        if (!arriving && !wasWalking && current === 'classroom' && !still) await travel('door', isLatest);
        if (!isLatest()) return;
        if (!arriving) await fade(false);
        const next = await loading;
        if (!isLatest()) return;

        const throughDoor = !arriving && !wasWalking && current === 'sensory' && room === 'classroom';
        if (open !== next) {
          if (open) scene.remove(open.model);
          open = next;
          scene.add(open.model);
          // The sensory room is dimmer, so its own lights show.
          const dim = room === 'sensory';
          sky.intensity = dim ? 2.5 : 2.6;
          sky.groundColor.set(dim ? '#dcd8f5' : '#f0e8dc'); // light bouncing up off the floor
          sun.intensity = dim ? 0.6 : 1.1;
          renderer.shadowMap.needsUpdate = true;
        }
        current = room;
        placeWalker();
        jump(still || (wasWalking && to === 'walk') ? to : throughDoor ? 'door' : 'whole');
        draw();
        await fade(true);
        if (!isLatest()) return;

        // Get the other room ready, so the door opens without a wait. If it fails, `go` will try again.
        load(room === 'classroom' ? 'sensory' : 'classroom').catch(() => undefined);
      }

      if (!changing) placeWalker();
      void fade(true);
      if (still) {
        jump(to);
        draw();
      } else {
        await travel(to, isLatest);
      }
      keepWalking(); // somebody may already be holding the joystick
    },

    /** Walks, until told something else. It does nothing unless the view is 'walk'. */
    steer(steps: Steps) {
      wanted = steps;
      keepWalking();
    },

    /** Starts the bubble tube, changes its colour or stops it. It only works while somebody is at it. */
    runTube(wanted: Wanted) {
      if (spot !== 'bubble-tube' || asleep) return;
      tube?.ask(wanted);
      keepBubbling();
    },

    /** Which of its places the basketball is waiting at. */
    ballSpot: () => ballSpot,

    /**
     * Throws the basketball, unless it is still on its way. `arrived` is called at the hoop,
     * and `stopped` once the ball is still again, with the place it stopped at.
     */
    throwBall(size: Throw, on: { arrived: (result: Result) => void; stopped: (result: Result, spot: number) => void }) {
      if (flying || spot !== 'basketball' || start || asleep || !ball) return;
      const moving = ball;
      const journey = throwFrom(ballSpot, size);
      const mine = ++thrown;
      flying = true;
      const finish = () => {
        putBall(journey.next);
        draw();
        on.stopped(journey.result, ballSpot);
      };

      if (wantsLessMovement()) {
        moving.showWay(journey);
        draw();
        on.arrived(journey.result);
        void wait(SHOW_WAY_MS).then(() => mine === thrown && finish());
        return;
      }
      let [time, last, arrived]: [number, number | undefined, boolean] = [0, undefined, false];
      const step = (now: number) => {
        if (mine !== thrown) return; // somebody left
        time += Math.min((now - (last ?? now)) / 1000, 0.1); // after a pause, carry on rather than jump ahead
        last = now;
        if (time >= secondsOf(journey)) return finish();
        moving.show(placeAt(journey, time));
        draw();
        if (!arrived && time >= journey.legs[0]!.seconds) {
          arrived = true;
          on.arrived(journey.result);
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },

    /** Turns the head, by degrees to the right and up. */
    look(right: number, up: number) {
      if (!canWalk()) return;
      walker = look(walker, right, up);
      keepWalking();
    },

    /** Stops moving when somebody leaves. The next visit starts with the whole room. */
    sleep() {
      latest++;
      asleep = true;
      putBall(0);
      wanted = STILL;
      canvas.classList.remove('shown');
      jump('whole');
    },

    /** Hangs a picture on the classroom's whiteboard, or takes it down. */
    pin(canvas: HTMLCanvasElement | undefined) {
      picture.pin(canvas);
      draw();
    },

    /** Where a point in the room is on the canvas, from 0 to 1 across and down. */
    find(position: Position): { across: number; down: number } {
      const { x, y } = new Vector3(...position).project(camera);
      return { across: (x + 1) / 2, down: (1 - y) / 2 };
    },
  };
}

/** A sheet of paper held up by two magnets. It is hidden until there is a picture to show. */
function makePicture() {
  const [width, height] = [1.2, 0.9];
  const paper = new MeshBasicMaterial();
  const model = new Group();
  const edge = new Mesh(new PlaneGeometry(width + 0.03, height + 0.03), new MeshBasicMaterial({ color: '#c9b8a0' }));
  edge.position.z = -0.003;
  model.add(edge, new Mesh(new PlaneGeometry(width, height), paper));
  for (const [x, color] of [[-0.5, '#e5484d'], [0.5, '#3b7fdb']] as const) {
    const magnet = new Mesh(new SphereGeometry(0.035, 16, 12), new MeshStandardMaterial({ color, roughness: 0.6 }));
    magnet.scale.z = 0.5;
    magnet.position.set(x, height / 2 - 0.02, 0.005);
    model.add(magnet);
  }
  let pinned = false;
  return {
    model,
    /** Shows the picture, if there is one and the board isn't being used for something else. */
    show(wanted: boolean) {
      model.visible = pinned && wanted;
    },
    pin(canvas: HTMLCanvasElement | undefined) {
      pinned = canvas !== undefined;
      if (!canvas) return;
      paper.map?.dispose();
      paper.map = new CanvasTexture(canvas);
      paper.map.colorSpace = SRGBColorSpace;
      paper.map.anisotropy = 4; // keeps the picture clear from the side
      paper.needsUpdate = true;
    },
  };
}

/** Puts something in the middle of the whiteboard, facing the room. */
function hangOnBoard(classroom: Group, picture: Group) {
  const board = classroom.getObjectByName('whiteboard');
  if (!board) throw new Error('The classroom model has no whiteboard.');
  const box = new Box3().setFromObject(board);
  box.getCenter(picture.position);
  picture.position.z = box.min.z - 0.01;
  picture.rotation.y = Math.PI;
  classroom.add(picture);
}

async function loadRoom(room: RoomId): Promise<Room> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: model } = await loader.loadAsync(`/models/${room}.glb`);
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.castShadow = !object.material.transparent;
    object.receiveShadow = true;
  });
  const isFree = readFloorPlan(room, model); // before adding anything that isn't furniture
  closeRoom(room, model);
  if (room === 'classroom') await addSigns(model);
  return { model, isFree };
}

/**
 * Adds a front wall and a ceiling, for when somebody is inside. Each is a flat sheet that only
 * shows from inside, so the room still looks open from the front and from above.
 */
function closeRoom(room: RoomId, model: Group) {
  const { width, height, depth } = ROOMS[room];
  const sheet = (high: number, colour: string) =>
    new Mesh(new PlaneGeometry(width, high), new MeshStandardMaterial({ color: colour, roughness: 1 }));
  const front = sheet(height, room === 'sensory' ? '#c9c5e8' : '#f4e9d8');
  front.position.set(0, height / 2, -depth / 2); // a sheet faces the back wall unless it is turned
  const ceiling = sheet(depth, room === 'sensory' ? '#dedbf5' : '#fffdf7');
  ceiling.material.emissive.set(ceiling.material.color).multiplyScalar(0.18); // facing down, it gets little light
  ceiling.position.y = height;
  ceiling.rotation.x = Math.PI / 2; // faces down
  model.add(front, ceiling);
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
