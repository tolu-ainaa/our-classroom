import type { Position, RoomId } from '../rooms.ts';
import type { Still, View, createRoomView } from '../scene/room-view.ts';
import { find } from './dom.ts';

type RoomView = ReturnType<typeof createRoomView>;
type Watcher = (still: Still | undefined, find: RoomView['find']) => void;

const stage = find('#stage');
const canvas = find<HTMLCanvasElement>('#stage canvas');
const message = find('#stage p');
const lessMovement = window.matchMedia('(prefers-reduced-motion: reduce)');

let view: Promise<RoomView> | undefined;
let request = 0;
let arriving = false;
let onBoard: HTMLCanvasElement | undefined;
const watchers: Watcher[] = [];

/** The 3D code is only downloaded the first time somebody needs it. */
function getView(): Promise<RoomView> {
  view ??= import('../scene/room-view.ts').then(({ createRoomView }) => {
    const ready: RoomView = createRoomView(canvas, {
      wantsLessMovement: () => lessMovement.matches,
      onStill: (still) => {
        for (const watch of watchers) watch(still, (position: Position) => ready.find(position));
      },
    });
    ready.pin(onBoard);
    return ready;
  });
  view.catch(() => (view = undefined)); // so that the next visit tries again
  return view;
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

/** Stops the 3D view when no room is on screen. */
export function restStage() {
  request++;
  arriving = false;
  withStage((ready) => ready.sleep());
}
