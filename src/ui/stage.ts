import type { PlaceId } from '../content/places.ts';
import type { Position, RoomId } from '../rooms.ts';
import type { RoomViewOptions, createRoomView } from '../scene/room-view.ts';
import { find } from './dom.ts';

type RoomView = ReturnType<typeof createRoomView>;
type Still = Parameters<RoomViewOptions['onStill']>[0];

const stage = find('#stage');
const canvas = find<HTMLCanvasElement>('#stage canvas');
const message = find('#stage p');
const lessMovement = window.matchMedia('(prefers-reduced-motion: reduce)');

let view: Promise<RoomView> | undefined;
let request = 0;
let onStill: (still: Still, find: RoomView['find']) => void = () => undefined;

/** The 3D code is only downloaded the first time somebody needs it. */
function getView(): Promise<RoomView> {
  view ??= import('../scene/room-view.ts').then(({ createRoomView }) => {
    const ready: RoomView = createRoomView(canvas, {
      wantsLessMovement: () => lessMovement.matches,
      onStill: (still) => onStill(still, (position: Position) => ready.find(position)),
    });
    return ready;
  });
  view.catch(() => (view = undefined)); // so that the next visit tries again
  return view;
}

/** Calls back when the view stands still, and with nothing when it starts to move. */
export function watchStage(callback: typeof onStill) {
  onStill = callback;
}

/** Shows a room inside part of a page, and goes to one place in it or sees the whole room. */
export async function showStage(page: HTMLElement, room: RoomId, to: PlaceId | 'whole', label: string) {
  const mine = ++request;
  const isLatest = () => mine === request;
  page.prepend(stage);
  canvas.setAttribute('aria-label', label);
  message.textContent = 'Getting the room ready…'; // stage.css hides this while a room is showing
  try {
    const ready = await getView();
    if (!isLatest()) return;
    await ready.go(room, to);
    if (isLatest()) message.textContent = '';
  } catch (error) {
    console.error(error);
    if (!isLatest()) return;
    canvas.classList.remove('shown');
    message.textContent = "The room can't open here. You can still use the picture buttons.";
  }
}

/** Stops the 3D view when no room is on screen. */
export function restStage() {
  request++;
  void view?.then((ready) => ready.sleep()).catch(() => undefined);
}
