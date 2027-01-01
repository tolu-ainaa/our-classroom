import { PAPER, describe, nameOf, nextSpot, onPaper, readMarks } from '../content/my-picture.ts';
import type { Mark } from '../content/my-picture.ts';
import { STAMPS } from '../content/stamps.ts';
import type { StampId } from '../content/stamps.ts';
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
    });
  }

  // --- Drawing with a finger, a pen or the mouse ---
  let line: { finger: number; points: number[] } | undefined;
  const spotOf = ({ clientX, clientY }: PointerEvent) => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    const onto = (part: number, size: number) => Math.round(Math.min(Math.max(part, 0), 1) * size);
    return { x: onto((clientX - left) / width, PAPER.width), y: onto((clientY - top) / height, PAPER.height) };
  };
  const extend = (event: PointerEvent) => {
    if (!paper || !line || event.pointerId !== line.finger) return;
    const { points } = line;
    const from = Math.max(points.length - 2, 0);
    // A fast finger makes several moves between two drawings of the screen.
    const moves = event.getCoalescedEvents?.() ?? [];
    for (const move of moves.length ? moves : [event]) {
      const { x, y } = spotOf(move);
      const [lastX = -9, lastY = -9] = points.slice(-2);
      if (Math.hypot(x - lastX, y - lastY) >= 2) points.push(x, y);
    }
    paintLine(paper, crayon, points.slice(from));
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return; // a resting hand or a second finger draws nothing
    if (stamping) return addStamp(spotOf(event));
    canvas.setPointerCapture(event.pointerId); // so a line can run off the paper and back on
    line = { finger: event.pointerId, points: [] };
    extend(event);
  });
  // Otherwise the browser takes a quick line for a swipe, and ignores the next tap, even on "Quiet".
  canvas.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
  canvas.addEventListener('pointermove', extend);
  const finish = (event: PointerEvent) => {
    if (!line || event.pointerId !== line.finger) return;
    saved.paper.push({ kind: 'line', crayon, points: line.points });
    line = undefined;
    changed('');
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);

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
