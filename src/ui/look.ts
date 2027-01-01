import type { RoomId } from '../rooms.ts';
import type { createRoomView } from '../scene/room-view.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import type { SymbolId } from '../symbols/symbols.ts';
import { find } from './dom.ts';

type Look = { name: string; symbol: SymbolId; colour: string; describe: string; next: RoomId };

/** What the "Look around" page says about each room. `colour` is a name from board.css. */
export const LOOKS: Record<RoomId, Look> = {
  classroom: {
    name: 'Classroom',
    symbol: 'classroom',
    colour: 'look',
    describe:
      'The classroom, seen from the front. Along the back are the sensory room door, the picture timetable, the calm corner, the whiteboard and the books. The toilet door is on the left and the pegs are on the right. Tables are in the middle, with the art corner and sports corner at the front.',
    next: 'sensory',
  },
  sensory: {
    name: 'Sensory room',
    symbol: 'sensory-room',
    colour: 'sensory-room',
    describe:
      'The sensory room, seen from the door. The bubble tube is on the left. Soft mats, a beanbag and cushions are at the back, with a moon light above and a cloud of hanging lights on the right.',
    next: 'classroom',
  },
};

/** The address for a room: /#look-classroom or /#look-sensory. */
export const lookAddress = (room: RoomId) => `#look-${room}`;

export function roomInAddress(hash: string): RoomId | undefined {
  return (Object.keys(LOOKS) as RoomId[]).find((room) => lookAddress(room) === hash);
}

/** Sets up the "Look around" page. The 3D code is only downloaded the first time somebody opens it. */
export function setUpLook() {
  const canvas = find<HTMLCanvasElement>('#look canvas');
  const message = find('#look-message');
  const door = find<HTMLAnchorElement>('#look-door');
  const lessMovement = window.matchMedia('(prefers-reduced-motion: reduce)');
  let view: Promise<ReturnType<typeof createRoomView>> | undefined;
  let wanted: RoomId | undefined;

  // Swap this page for the other room's, so Back always leads to the board, never through old rooms.
  door.addEventListener('click', (event) => {
    event.preventDefault();
    location.replace(door.href);
  });

  const getView = () => {
    view ??= import('../scene/room-view.ts').then(({ createRoomView }) =>
      createRoomView(canvas, () => lessMovement.matches),
    );
    view.catch(() => (view = undefined)); // so that the next visit tries again
    return view;
  };

  const openRoom = async (room: RoomId) => {
    message.textContent = 'Getting the room ready…'; // look.css hides this while a room is showing
    try {
      const ready = await getView();
      if (wanted !== room) return;
      await ready.go(room);
      if (wanted === room) message.textContent = '';
    } catch (error) {
      console.error(error);
      if (wanted !== room) return;
      canvas.classList.remove('shown');
      message.textContent = "The room can't open here. You can still use the picture buttons.";
    }
  };

  return {
    open(room: RoomId) {
      wanted = room;
      const { name, describe, next } = LOOKS[room];
      find('#look-name').textContent = name;
      canvas.setAttribute('aria-label', describe);
      door.href = lookAddress(next);
      door.dataset.place = LOOKS[next].colour;
      find<HTMLImageElement>('#look-door img').src = symbolUrl(LOOKS[next].symbol);
      find('#look-door span').textContent = LOOKS[next].name;
      void openRoom(room);
    },
    close() {
      wanted = undefined;
      void view?.then((ready) => ready.stop());
    },
  };
}
