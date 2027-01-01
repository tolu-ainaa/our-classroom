import { DRAWINGS, drawingUrl } from '../content/drawings.ts';
import { PLAYING } from '../content/playing.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import type { SymbolId } from '../symbols/symbols.ts';
import { setUpBounce } from './bounce.ts';
import { setUpColouring } from './colouring.ts';
import { find } from './dom.ts';
import { setUpPictureViewer } from './picture-viewer.ts';
import { showStage } from './stage.ts';

type CornerInfo = { name: string; symbol: SymbolId; describe: string };

/** The corners with things to do. Each has its own page, named after it: /#art. */
export const CORNERS = {
  art: {
    name: 'Art corner',
    symbol: 'crayons',
    describe: 'The art corner: a low table with crayons, two stools, an easel, and drawings on the wall.',
  },
  sports: {
    name: 'Sports corner',
    symbol: 'ball',
    describe: 'The sports corner: a yellow mat with a basketball hoop, a ball, cones and a box of balls.',
  },
} as const satisfies Record<string, CornerInfo>;

export type CornerId = keyof typeof CORNERS;

/** The pop-ups, and the corner each one opens over. Each has its own address too: /#drawings. */
const POP_UPS = {
  drawings: { corner: 'art', name: 'Drawings' },
  colouring: { corner: 'art', name: 'Colouring' },
  draw: { corner: 'art', name: 'Draw' },
  playing: { corner: 'sports', name: 'Playing' },
  bounce: { corner: 'sports', name: 'Bounce' },
} as const satisfies Record<string, { corner: CornerId; name: string }>;

export type PopUpId = keyof typeof POP_UPS;

const popUpIds = Object.keys(POP_UPS) as PopUpId[];
const cornerIds = Object.keys(CORNERS) as CornerId[];

/** The corner in an address, and the pop-up open over it, if any. */
export function cornerInAddress(hash: string): { corner: CornerId; popUp?: PopUpId; name: string } | undefined {
  const popUp = popUpIds.find((id) => `#${id}` === hash);
  if (popUp) return { popUp, ...POP_UPS[popUp] };
  const corner = cornerIds.find((id) => `#${id}` === hash);
  return corner && { corner, name: CORNERS[corner].name };
}

/** Sets up the corners' pages and everything in their pop-ups, except drawing, which has its own file. */
export function setUpCorners() {
  const popUps = Object.fromEntries(popUpIds.map((id) => [id, find(`#${id}`)])) as Record<PopUpId, HTMLElement>;

  for (const id of cornerIds) {
    for (const picture of document.querySelectorAll<HTMLImageElement>(`#${id} .corner-symbol`)) {
      picture.src = symbolUrl(CORNERS[id].symbol);
    }
  }
  const pictures: Partial<Record<PopUpId | 'basketball', string>> = {
    drawings: drawingUrl('rainbow'),
    colouring: symbolUrl('colour'),
    playing: symbolUrl('play'),
    bounce: symbolUrl('bounce'),
    basketball: symbolUrl('basketball'), // a page of its own, not a pop-up
  };
  for (const [id, url] of Object.entries(pictures)) find<HTMLImageElement>(`.activities [href="#${id}"] img`).src = url;

  setUpColouring();
  /** What each pop-up does when somebody opens it, rather than comes back to it. */
  const starts: Partial<Record<PopUpId, () => void>> = {
    drawings: setUpPictureViewer('drawing', popUps.drawings, DRAWINGS.map(({ id, name }) => ({ url: drawingUrl(id), name }))).start,
    playing: setUpPictureViewer('play', popUps.playing, PLAYING.map(({ symbol, name }) => ({ url: symbolUrl(symbol), name }))).start,
    bounce: setUpBounce(popUps.bounce).start,
  };

  window.addEventListener('keydown', ({ key }) => {
    if (key !== 'Escape') return;
    Object.values(popUps).find((popUp) => !popUp.hidden)?.querySelector<HTMLElement>('.close')?.click();
  });

  return {
    popUps,
    open(corner: CornerId) {
      void showStage(find(`#${corner} .window`), 'classroom', corner, CORNERS[corner].describe);
    },
    /** Opens one pop-up, or closes them all. While one is open, nothing behind it can be pressed. */
    showPopUp(open: PopUpId | undefined, fromTheStart: boolean) {
      if (open && fromTheStart) starts[open]?.();
      for (const id of popUpIds) popUps[id].hidden = id !== open;
      for (const id of cornerIds) find(`#${id}`).inert = open !== undefined;
    },
  };
}
