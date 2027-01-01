import { CRAYONS } from '../content/colouring.ts';
import { PAPER, describe, nameOf, nextSpot, onPaper, readMarks } from '../content/my-picture.ts';
import type { Mark } from '../content/my-picture.ts';
import { STAMPS } from '../content/stamps.ts';
import type { StampId } from '../content/stamps.ts';
import { ARROWS, movePen } from '../play/pen.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { FIRST_CRAYON, fillCrayons } from './crayons.ts';
import { find } from './dom.ts';
import { makePaper, paint, paintLine } from './paint.ts';
import { pinOnBoard, showStage } from './stage.ts';
import { svgPart } from './svg.ts';

export const MY_PICTURE_ADDRESS = '#my-picture';

const SAVE_NAME = 'our-classroom-picture';

/** The paper being drawn on, the picture on the board, and whether that one is up. Kept on this device only. */
type Saved = { paper: Mark[]; pinned: Mark[]; up: boolean };

function readSaved(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_NAME) ?? '{}') as Partial<Record<keyof Saved, unknown>>;
    return { paper: readMarks(saved.paper), pinned: readMarks(saved.pinned), up: saved.up === true };
  } catch {
    return { paper: [], pinned: [], up: false }; // saving is turned off, or the save is damaged
  }
}

/** Sets up drawing: crayon lines by finger, or stamps by one press, and the picture pinned on the classroom board. */
export function setUpDraw() {
  const canvas = find<HTMLCanvasElement>('#paper');
  const paperBox = find('#paper-box');
  const message = find('#paper-message');
  const undo = find<HTMLButtonElement>('#draw-undo');
  const clear = find<HTMLButtonElement>('#draw-clear');
  const pin = find<HTMLButtonElement>('#draw-pin');
  const crayonBox = find('#draw-crayons');
  const stampBox = find('#draw-stamps');
  const board = document.createElement('canvas'); // the picture that hangs in the 3D classroom
  const paper = makePaper(canvas);
  const boardPaper = makePaper(board);
  const saved = readSaved();
  let crayon = FIRST_CRAYON;
  let stamp: StampId = 'star';
  let stamping = false;

  const save = () => {
    try {
      localStorage.setItem(SAVE_NAME, JSON.stringify(saved));
    } catch {
      // Saving is turned off or full. The picture still works until the page closes.
    }
  };

  const refresh = () => {
    const isEmpty = onPaper(saved.paper).length === 0;
    undo.disabled = saved.paper.length === 0;
    clear.disabled = pin.disabled = isEmpty;
    canvas.setAttribute('aria-label', `Your paper: ${describe(saved.paper)}`);
  };

  const changed = (said: string) => {
    if (paper) paint(paper, saved.paper);
    message.textContent = said;
    refresh();
    save();
  };

  const addStamp = (spot: { x: number; y: number }) => {
    saved.paper.push({ kind: 'stamp', stamp, ...spot });
    changed(`${nameOf(stamp)} added`);
  };

  // --- The crayons and stamps ---
  fillCrayons(crayonBox, 'draw-crayon', (picked) => (crayon = picked));
  const stampButtons = STAMPS.map(({ id, name, parts }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'crayon stamp';
    const picture = svgPart('svg', { viewBox: '-2 -2 104 104', 'aria-hidden': 'true' });
    picture.append(...parts.map(({ path, colour }) => svgPart('path', { d: path, fill: colour })));
    button.append(picture, name);
    button.addEventListener('click', () => {
      stamp = id;
      for (const other of stampButtons) other.setAttribute('aria-pressed', String(other === button));
      addStamp(nextSpot(saved.paper)); // so one press is enough, with no aiming
    });
    button.setAttribute('aria-pressed', String(id === stamp));
    return button;
  });
  stampBox.append(...stampButtons);
  for (const tool of document.querySelectorAll<HTMLInputElement>('input[name="draw-tool"]')) {
    tool.addEventListener('change', () => {
      stamping = tool.value === 'stamps';
      crayonBox.hidden = stamping;
      stampBox.hidden = !stamping;
      showKeys();
      // Stamps find their own spot, so one switch doesn't need the paper for them.
      if (stamping) delete paperBox.dataset.group;
      else paperBox.dataset.group = '';
    });
  }

  // --- Drawing with a finger, a pen or the mouse ---
  let line: { finger: number; points: number[] } | undefined;
  const spotOf = ({ clientX, clientY }: PointerEvent) => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    const onto = (part: number, size: number) => Math.round(Math.min(Math.max(part, 0), 1) * size);
    return { x: onto((clientX - left) / width, PAPER.width), y: onto((clientY - top) / height, PAPER.height) };
  };
  const extendTo = (spots: readonly { x: number; y: number }[]) => {
    if (!paper || !line) return;
    const { points } = line;
    const from = Math.max(points.length - 2, 0);
    for (const { x, y } of spots) {
      const [lastX = -9, lastY = -9] = points.slice(-2);
      if (Math.hypot(x - lastX, y - lastY) >= 2) points.push(x, y);
    }
    paintLine(paper, crayon, points.slice(from));
  };
  const extend = (event: PointerEvent) => {
    if (event.pointerId !== line?.finger) return;
    // A fast finger makes several moves between two drawings of the screen.
    const moves = event.getCoalescedEvents?.() ?? [];
    extendTo((moves.length ? moves : [event]).map(spotOf));
  };
  const endLine = (said: string) => {
    if (!line) return;
    saved.paper.push({ kind: 'line', crayon, points: line.points });
    line = undefined;
    changed(said);
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return; // a resting hand or a second finger draws nothing
    liftPen();
    if (stamping) return addStamp(spotOf(event));
    canvas.setPointerCapture(event.pointerId); // so a line can run off the paper and back on
    line = { finger: event.pointerId, points: [] };
    extend(event);
  });
  // Otherwise the browser takes a quick line for a swipe, and ignores the next tap, even on "Quiet".
  canvas.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
  canvas.addEventListener('pointermove', extend);
  const finish = (event: PointerEvent) => {
    if (event.pointerId === line?.finger) endLine('');
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);

  // --- Drawing with the keyboard: arrow keys move the crayon, and the space bar puts it down and lifts it ---
  const KEYBOARD = -1; // stands in for a finger's number
  const TAP = 8; // how far one quick press goes, in the paper's own units
  const SPEED = 110; // units a second while a key is held
  const pen = find('#pen');
  let spot = { x: PAPER.width / 2, y: PAPER.height / 2 };
  const held = new Set<string>();
  let moving: number | undefined;

  const showKeys = () => (find('#paper-keys').textContent = `Arrow keys move. Space ${stamping ? 'stamps' : 'starts and stops'}.`);
  const showPen = () => {
    pen.style.left = `${(spot.x / PAPER.width) * 100}%`;
    pen.style.top = `${(spot.y / PAPER.height) * 100}%`;
    pen.style.setProperty('--crayon', CRAYONS.find(({ id }) => id === crayon)!.colour);
    pen.classList.toggle('down', line?.finger === KEYBOARD);
    Object.assign(arrows.style, { left: pen.style.left, top: pen.style.top });
    // An arrow goes away when the crayon is at that edge of the paper.
    for (const { button, keys } of ways) {
      const { x, y } = movePen(spot, keys, STROKE);
      button.disabled = Math.hypot(x - spot.x, y - spot.y) < STROKE / 2;
    }
  };
  // For one switch: an arrow for each way, like the hours on a clock. Each press draws one short line.
  const STROKE = 40;
  const WAYS = [['Up'], ['Up', 'Right'], ['Right'], ['Down', 'Right'], ['Down'], ['Down', 'Left'], ['Left'], ['Up', 'Left']];
  const arrows = find('#pen-arrows');
  const ways = WAYS.map((way, i) => {
    const keys = way.map((side) => `Arrow${side}`);
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1; // keyboards use the arrow keys
    button.setAttribute('aria-label', way.join(' and ').toLowerCase());
    const angle = (i * Math.PI) / 4;
    Object.assign(button.style, { left: `${Math.sin(angle) * 3.5}rem`, top: `${-Math.cos(angle) * 3.5}rem` });
    const picture = svgPart('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' });
    picture.append(svgPart('path', { d: 'M50 8 88 56H64V92H36V56H12Z', transform: `rotate(${i * 45} 50 50)` }));
    button.append(picture);
    button.addEventListener('click', () => {
      liftPen();
      line = { finger: KEYBOARD, points: [] };
      extendTo([penSpot()]);
      spot = movePen(spot, keys, STROKE);
      extendTo([penSpot()]);
      endLine('Line drawn');
      showPen();
    });
    arrows.append(button);
    return { button, keys };
  });

  const penSpot = () => ({ x: Math.round(spot.x), y: Math.round(spot.y) });
  const movePenBy = (distance: number) => {
    spot = movePen(spot, held, distance);
    if (line?.finger === KEYBOARD) extendTo([penSpot()]);
    showPen();
  };
  const stopMoving = () => {
    held.clear();
    if (moving !== undefined) cancelAnimationFrame(moving);
    moving = undefined;
  };
  /** Ends a line drawn with keys. Used whenever somebody moves on to something else. */
  const liftPen = () => {
    stopMoving();
    if (line?.finger === KEYBOARD) endLine('Crayon up');
    showPen();
  };
  const startMoving = () => {
    if (moving !== undefined) return;
    const start = performance.now() + 250; // a quick press makes one small step, and no more
    let last = start;
    const step = (now: number) => {
      if (now > start) movePenBy((Math.min(now - last, 100) / 1000) * SPEED);
      last = Math.max(now, start);
      moving = requestAnimationFrame(step);
    };
    moving = requestAnimationFrame(step);
  };
  canvas.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const presses = event.key === ' ' || event.key === 'Enter';
    if (!presses && !(event.key in ARROWS)) return;
    event.preventDefault(); // these keys would scroll the page
    if (event.repeat || (line && line.finger !== KEYBOARD)) return;
    canvas.classList.add('used');
    if (!presses) {
      held.add(event.key);
      movePenBy(TAP);
      startMoving();
    } else if (stamping) {
      addStamp(penSpot());
    } else if (line) {
      liftPen();
    } else {
      line = { finger: KEYBOARD, points: [] };
      extendTo([penSpot()]);
      message.textContent = 'Crayon down';
      showPen();
    }
  });
  canvas.addEventListener('keyup', ({ key }) => {
    held.delete(key);
    if (held.size === 0) stopMoving();
  });
  canvas.addEventListener('focus', () => {
    canvas.classList.remove('used'); // show what the keys do again
    showPen();
  });
  canvas.addEventListener('blur', liftPen);
  showKeys();
  showPen();

  // --- Undo, a clean sheet, and pinning ---
  // A button that can't be pressed loses the keyboard's place, so move to one that can.
  const keepPlace = (button: HTMLButtonElement) => {
    if (!button.disabled) return;
    const next = [undo, clear, pin].find((other) => !other.disabled) ?? find('input[name="draw-tool"]:checked');
    next.focus({ preventScroll: true });
  };
  undo.addEventListener('click', () => {
    saved.paper.pop();
    changed('Undone');
    keepPlace(undo);
  });
  clear.addEventListener('click', () => {
    saved.paper.push({ kind: 'clear' });
    changed('Clean paper');
    keepPlace(clear);
  });
  pin.addEventListener('click', () => {
    saved.pinned = onPaper(saved.paper);
    saved.up = true;
    hang();
    location.hash = MY_PICTURE_ADDRESS;
  });

  // --- The picture on the board ---
  const takeDown = find<HTMLButtonElement>('#take-down');
  const isUp = () => saved.up && saved.pinned.length > 0;
  const hang = () => {
    if (boardPaper) paint(boardPaper, saved.pinned);
    pinOnBoard(isUp() && boardPaper ? board : undefined);
    save();
    showBoard();
  };
  const showBoard = () => {
    takeDown.hidden = saved.pinned.length === 0;
    takeDown.textContent = isUp() ? 'Take it down' : 'Put it back';
    find('#my-picture .words').textContent = isUp() ? "It's on the board!" : 'The board is empty.';
  };
  takeDown.addEventListener('click', () => {
    saved.up = !saved.up;
    hang();
  });

  for (const picture of document.querySelectorAll<HTMLImageElement>('.draw-symbol')) picture.src = symbolUrl('draw');
  if (paper) paint(paper, saved.paper);
  refresh();
  hang();

  return {
    openBoard() {
      const what = isUp() ? `with your picture on it: ${describe(saved.pinned)}` : 'with nothing on it';
      void showStage(find('#my-picture .window'), 'classroom', 'board', `The whiteboard in the classroom, ${what}.`);
    },
  };
}
