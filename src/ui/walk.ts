import type { RoomId } from '../rooms.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { find } from './dom.ts';
import { LOOKS, lookAddress } from './look.ts';
import { isFlat, showStage, watchStage, withStage } from './stage.ts';

/** The address for walking in a room: /#walk-classroom or /#walk-sensory. */
export const walkAddress = (room: RoomId) => `#walk-${room}`;

export function walkInAddress(hash: string): RoomId | undefined {
  return (Object.keys(LOOKS) as RoomId[]).find((room) => walkAddress(room) === hash);
}

type Push = { forward?: number; side?: number; turn?: number };

/** What each key does. These are places on the keyboard, so W, A, S and D work on any layout. */
const KEYS: Record<string, Push> = {
  KeyW: { forward: 1 },
  KeyS: { forward: -1 },
  KeyA: { side: -1 },
  KeyD: { side: 1 },
  ArrowUp: { forward: 1 },
  ArrowDown: { forward: -1 },
  ArrowLeft: { turn: -1 },
  ArrowRight: { turn: 1 },
};

/** Looking up and down, in degrees for each press. Holding the key carries on. */
const TILTS: Record<string, number> = { PageUp: 5, PageDown: -5 };

/** One press of a button for one switch: about a metre forward, or an eighth of a turn. */
const ONE_STEP: Record<string, { push: Push; ms: number }> = {
  forward: { push: { forward: 1 }, ms: 800 },
  left: { push: { turn: -1 }, ms: 640 },
  right: { push: { turn: 1 }, ms: 640 },
};

const DRAG_TURN = 100; // degrees for a drag right across the room

/** Sets up the "Walk" page: a joystick, the keyboard, and sliding the room to look around. */
export function setUpWalk() {
  const page = find('#walk');
  const room3d = find('#walk .window');
  const stick = find('#stick');
  const knob = find('#stick .knob');
  const door = find<HTMLAnchorElement>('#walk-door');
  const heading = find('#walk-name');

  const held = new Set<string>();
  let push: Push = {}; // from the joystick

  const steer = () => {
    const pushes = [push, ...[...held].map((key) => KEYS[key]!)];
    const total = (part: keyof Push) => {
      const sum = pushes.reduce((all, one) => all + (one[part] ?? 0), 0);
      return Math.min(Math.max(sum, -1), 1);
    };
    withStage((view) => view.steer({ forward: total('forward'), side: total('side'), turn: total('turn') }));
  };

  let stepping: number | undefined;
  const letGo = () => {
    window.clearTimeout(stepping);
    held.clear();
    push = {};
    knob.style.translate = '';
    steer();
  };

  // The joystick. It jumps to the finger, so pressing one edge works as well as sliding.
  let thumb: number | undefined;
  const moveStick = ({ clientX, clientY }: PointerEvent) => {
    const { left, top, width } = stick.getBoundingClientRect();
    const reach = width * 0.32; // how far the knob can go from the middle
    let [x, y] = [(clientX - left - width / 2) / reach, (clientY - top - width / 2) / reach];
    const far = Math.max(Math.hypot(x, y), 1);
    [x, y] = [x / far, y / far];
    knob.style.translate = `${x * reach}px ${y * reach}px`;
    // A thumb is never perfectly straight, so small wobbles don't count.
    const steady = (part: number) => Math.sign(part) * Math.max((Math.abs(part) - 0.25) / 0.75, 0);
    push = { forward: steady(-y), turn: steady(x) };
    steer();
  };
  stick.addEventListener('pointerdown', (event) => {
    if (thumb !== undefined || event.button !== 0) return;
    thumb = event.pointerId;
    stick.setPointerCapture(thumb);
    moveStick(event);
  });
  stick.addEventListener('pointermove', (event) => {
    if (event.pointerId === thumb) moveStick(event);
  });
  stick.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId !== thumb) return;
    thumb = undefined;
    push = {};
    knob.style.translate = '';
    steer();
  });

  for (const button of document.querySelectorAll<HTMLElement>('#steps button')) {
    button.addEventListener('click', () => {
      const one = ONE_STEP[button.dataset.step!]!;
      letGo();
      push = one.push;
      steer();
      stepping = window.setTimeout(letGo, one.ms);
    });
  }

  // Slide the room with a finger or a mouse to look around.
  let slide: { id: number; x: number; y: number } | undefined;
  room3d.addEventListener('pointerdown', (event) => {
    if (slide || event.button !== 0 || door.contains(event.target as Node)) return;
    slide = { id: event.pointerId, x: event.clientX, y: event.clientY };
    room3d.setPointerCapture(event.pointerId);
  });
  room3d.addEventListener('pointermove', (event) => {
    if (event.pointerId !== slide?.id) return;
    const degrees = DRAG_TURN / room3d.clientWidth;
    const [right, up] = [(slide.x - event.clientX) * degrees, (event.clientY - slide.y) * degrees];
    slide = { id: slide.id, x: event.clientX, y: event.clientY };
    withStage((view) => view.look(right, up));
  });
  room3d.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId === slide?.id) slide = undefined;
  });

  window.addEventListener('keydown', (event) => {
    if (page.hidden || event.ctrlKey || event.metaKey || event.altKey) return;
    const tilt = TILTS[event.code];
    if (tilt === undefined && !(event.code in KEYS)) return;
    event.preventDefault(); // these keys would scroll the page
    if (tilt !== undefined) return withStage((view) => view.look(0, tilt));
    if (event.repeat) return;
    held.add(event.code);
    steer();
  });
  window.addEventListener('keyup', (event) => {
    if (held.delete(event.code)) steer();
  });
  window.addEventListener('blur', letGo); // or a key let go in another window would never stop

  watchStage((still) => {
    const show = still?.spot === 'walk' && still.atDoor;
    if (door.hidden === !show) return;
    if (!show && document.activeElement === door) heading.focus({ preventScroll: true });
    door.hidden = !show;
  });

  // Swap this page for the other room's, so Back always leaves walking in one press.
  door.addEventListener('click', (event) => {
    event.preventDefault();
    heading.focus({ preventScroll: true }); // the button is about to go
    location.replace(door.href);
  });

  return {
    open(room: RoomId) {
      const next = LOOKS[room].next;
      heading.textContent = LOOKS[room].name;
      find<HTMLAnchorElement>('#walk .back').href = lookAddress(room);
      door.href = walkAddress(next);
      door.dataset.place = LOOKS[next].colour;
      find<HTMLImageElement>('#walk-door img').src = symbolUrl(LOOKS[next].symbol);
      find('#walk-door span').textContent = LOOKS[next].name;
      const opening = showStage(
        room3d,
        room,
        'walk',
        `Inside the ${LOOKS[room].name.toLowerCase()}. Use the arrow keys to walk and turn, and Page Up and Page Down to look up and down. Back leads to buttons for each place.`,
      );
      // Walking needs real 3D. Without it, go to the same room's pictures and buttons instead.
      void opening.then(() => {
        if (isFlat() && location.hash === walkAddress(room)) location.replace(lookAddress(room));
      });
    },
    close: letGo,
  };
}
