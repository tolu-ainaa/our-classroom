import { hideCalmCorner } from '../content/content.ts';
import type { Position, RoomId } from '../rooms.ts';
import type { RoomViewOptions, Still, View, createRoomView } from '../scene/room-view.ts';
import { find } from './dom.ts';
import { wantsLessMovement } from './settings.ts';

type RoomView = ReturnType<typeof createRoomView>;
type Watcher = (still: Still | undefined, find: RoomView['find']) => void;

const stage = find('#stage');
let canvas = find<HTMLCanvasElement>('#stage canvas');
const message = find('#stage p');

let view: Promise<RoomView> | undefined;
let request = 0;
let arriving = false;
let onBoard: HTMLCanvasElement | undefined;
const watchers: Watcher[] = [];
let again: (() => void) | undefined; // shows the page that is open now once more

const BACK_MS = 4000; // how long the 3D has to come back after a tablet drops it

/**
 * True when still pictures stand in for the 3D rooms. A helper can ask for that by adding ?no-3d to the
 * address, such as for a very slow tablet.
 */
let flat: boolean | undefined;

export const isFlat = () => (flat ??= new URLSearchParams(location.search).has('no-3d') || !has3D());

function has3D(): boolean {
  const context = document.createElement('canvas').getContext('webgl2');
  context?.getExtension('WEBGL_lose_context')?.loseContext(); // a browser only allows a few at once
  return context !== null;
}

/** Uses still pictures from now on. A canvas that was used for 3D can't be drawn on, so it needs a new one. */
function goFlat() {
  flat = true;
  view = undefined;
  const next = canvas.cloneNode() as HTMLCanvasElement;
  next.classList.remove('shown');
  canvas.replaceWith(next);
  canvas = next;
  watchForLoss();
}

/** A tablet may drop the 3D while another app is open. It nearly always comes back by itself. */
function watchForLoss() {
  let waiting: number | undefined;
  canvas.addEventListener('webglcontextlost', () => {
    waiting = window.setTimeout(() => {
      goFlat();
      again?.();
    }, BACK_MS);
  });
  canvas.addEventListener('webglcontextrestored', () => window.clearTimeout(waiting));
}
watchForLoss();

/** The code for the rooms is only downloaded the first time somebody needs it. */
async function makeView(): Promise<RoomView> {
  const options: RoomViewOptions = {
    wantsLessMovement,
    hideCalmCorner,
    onStill: (still) => {
      for (const watch of watchers) watch(still, (position: Position) => ready.find(position));
    },
  };
  let ready: RoomView;
  if (!isFlat()) {
    const { createRoomView } = await import('../scene/room-view.ts');
    try {
      ready = createRoomView(canvas, options);
      ready.pin(onBoard);
      return ready;
    } catch (error) {
      console.warn('This device has no 3D, so the rooms are still pictures.', error);
      goFlat();
    }
  }
  const { createFlatView } = await import('../scene/flat-view.ts');
  ready = createFlatView(canvas, options);
  ready.pin(onBoard);
  return ready;
}

function getView(): Promise<RoomView> {
  if (view) return view;
  const making = makeView();
  view = making;
  making.catch(() => view === making && (view = undefined)); // so that the next visit tries again
  return making;
}

/** Calls back when the view stands still, and with nothing when it starts to move. */
export function watchStage(watch: Watcher) {
  watchers.push(watch);
}

/** True from when a page asks for a room until the camera gets there, or the room fails to open. */
export const isArriving = () => arriving;

/** Does something with the 3D view, if it has been opened. */
export function withStage(use: (view: RoomView) => void) {
  void view?.then(use).catch(() => undefined); // showStage already says if the room can't open
}

/** Hangs a picture on the classroom's whiteboard, or takes it down. It is there whenever the room opens. */
export function pinOnBoard(picture: HTMLCanvasElement | undefined) {
  onBoard = picture;
  withStage((ready) => ready.pin(picture));
}

/**
 * Shows a room inside part of a page: one place in it, the whole room, or walking around.
 * Gives back false if the room can't open.
 */
export async function showStage(page: HTMLElement, room: RoomId, to: View, label: string): Promise<boolean> {
  const mine = ++request;
  again = () => void showStage(page, room, to, label);
  const isLatest = () => mine === request;
  arriving = true;
  page.prepend(stage);
  canvas.setAttribute('aria-label', label);
  message.textContent = 'Getting the room ready…'; // stage.css hides this while a room is showing
  try {
    const ready = await getView();
    if (!isLatest()) return true;
    await ready.go(room, to);
    if (isLatest()) message.textContent = '';
    return true;
  } catch (error) {
    console.error(error);
    if (!isLatest()) return true; // somebody has moved on, so it no longer matters
    canvas.classList.remove('shown');
    message.textContent = "The room can't open here. You can still use the picture buttons.";
    return false;
  } finally {
    if (isLatest()) arriving = false;
  }
}

/** Stops the 3D view when no room is on screen. `resting` is for "Quiet", so that somebody walking can carry on afterwards. */
export function restStage(resting = false) {
  request++;
  again = undefined;
  arriving = false;
  withStage((ready) => ready.sleep(resting));
}
