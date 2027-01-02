import { places } from '../content/content.ts';
import type { PlaceId } from '../content/places.ts';
import type { Position, RoomId } from '../rooms.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import type { OwnSymbol, SymbolId } from '../symbols/symbols.ts';
import { CORNERS } from './corners.ts';
import { find } from './dom.ts';
import { isFlat, showStage, watchStage } from './stage.ts';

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

/**
 * The symbols in the rooms. Each floats a little above its place, in metres, so it doesn't cover it.
 * The table's is lower, which leaves room for the whiteboard's behind it on a small phone.
 */
const PIN_HEIGHTS: Partial<Record<PlaceId, number>> = { pegs: 1.3, table: -0.4, toilet: 1.35, 'bubble-tube': 1.35 };

type PinSpot = { id: string; name: string; symbol: SymbolId | OwnSymbol; room: RoomId; at: Position };

/** Sets up the "Look around" page, with a symbol to press at each place in the room. */
export function setUpLook() {
  const door = find<HTMLAnchorElement>('#look-door');
  const walk = find<HTMLAnchorElement>('#look-walk');
  find<HTMLImageElement>('#look-walk img').src = symbolUrl('walk');
  const canvasWindow = find('#look .window');
  const heading = find('#look-name');

  const spots: readonly PinSpot[] = [
    ...places.flatMap(({ id, name, symbol, room, position: [x, y, z] }) => {
      const height = PIN_HEIGHTS[id]; // none for the sensory room, which has its own big button
      return height === undefined ? [] : [{ id, name, symbol, room, at: [x, y + height, z] as const }];
    }),
    { id: 'art', ...CORNERS.art, room: 'classroom', at: [2.75, 0.8, -2] },
    { id: 'match', name: 'Whiteboard', symbol: 'teacher', room: 'classroom', at: [-0.7, 1.5, 3.4] },
    { id: 'sports', ...CORNERS.sports, room: 'classroom', at: [-2.45, 0.3, -2.3] },
  ];
  const pins = spots.map(({ id, name, symbol, room, at }) => {
    const pin = document.createElement('a');
    pin.className = 'pin';
    pin.href = `#${id}`;
    pin.dataset.place = id;
    pin.hidden = true;
    const picture = document.createElement('img');
    picture.loading = 'lazy'; // not needed until somebody looks around
    picture.src = symbolUrl(symbol);
    picture.alt = '';
    const label = document.createElement('span');
    label.textContent = name;
    pin.append(picture, label);
    return { pin, room, at };
  });
  find('#look-pins').append(...pins.map(({ pin }) => pin));

  let pressed: string | undefined; // the symbol somebody is coming back from

  // The symbols wait until the view stands still, so nobody has to press a moving target.
  watchStage((still, findPoint) => {
    for (const { pin, room, at } of pins) {
      pin.hidden = still?.spot !== 'whole' || still.room !== room;
      if (pin.hidden) continue;
      const { across, down } = findPoint(at);
      pin.style.left = `${across * 100}%`;
      // Keyboard and switch users carry on from the symbol they pressed, unless they have moved on.
      if (pin.dataset.place === pressed) {
        pressed = undefined;
        if (document.activeElement === heading) pin.focus({ preventScroll: true });
      }
      pin.style.top = `max(4.75rem, ${down * 100}%)`; // never up over the Back button
    }
  });

  // Swap this page for the other room's, so Back never goes through old rooms.
  door.addEventListener('click', (event) => {
    event.preventDefault();
    location.replace(door.href);
  });

  return {
    /** `from` is the place somebody is coming back from, if any. */
    open(room: RoomId, from?: string) {
      pressed = from;
      const { name, describe, next } = LOOKS[room];
      heading.textContent = name;
      walk.href = `#walk-${room}`;
      door.href = lookAddress(next);
      door.dataset.place = LOOKS[next].colour;
      find<HTMLImageElement>('#look-door img').src = symbolUrl(LOOKS[next].symbol);
      find('#look-door span').textContent = LOOKS[next].name;
      walk.hidden = isFlat(); // walking needs 3D
      void showStage(canvasWindow, room, 'whole', describe).then(() => (walk.hidden = isFlat()));
    },
  };
}
