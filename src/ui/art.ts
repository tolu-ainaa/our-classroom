import { DRAWINGS, drawingUrl } from '../content/drawings.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { setUpColouring } from './colouring.ts';
import { find } from './dom.ts';
import { showStage } from './stage.ts';

export const ART_ADDRESS = '#art';

/** The pop-ups over the art corner, and their names. Each one's address is its name here: /#drawings. */
export const ART_POP_UPS = { drawings: 'Drawings', colouring: 'Colouring', draw: 'Draw' } as const;

export type ArtPopUp = keyof typeof ART_POP_UPS;

export function popUpInAddress(hash: string): ArtPopUp | undefined {
  return (Object.keys(ART_POP_UPS) as ArtPopUp[]).find((id) => `#${id}` === hash);
}

/** Sets up the art corner's page and its pop-ups: drawings to look through, pictures to colour in, and paper to draw on. */
export function setUpArt() {
  const page = find('#art');
  const popUps = { drawings: find('#drawings'), colouring: find('#colouring'), draw: find('#draw') };
  const picture = find<HTMLImageElement>('#drawing');
  let shown = 0;
  setUpColouring();

  for (const symbol of page.querySelectorAll<HTMLImageElement>('.art-symbol')) symbol.src = symbolUrl('crayons');
  find<HTMLImageElement>('#art-drawings img').src = drawingUrl('rainbow');
  find<HTMLImageElement>('#art-colouring img').src = symbolUrl('colour');

  const show = (index: number) => {
    shown = (index + DRAWINGS.length) % DRAWINGS.length; // after the last comes the first again
    const { id, name } = DRAWINGS[shown]!;
    picture.src = drawingUrl(id);
    find('#drawing-name').textContent = name;
    find('#drawing-count').textContent = `${shown + 1} of ${DRAWINGS.length}`;
  };
  find('#drawing-before').addEventListener('click', () => show(shown - 1));
  find('#drawing-next').addEventListener('click', () => show(shown + 1));
  window.addEventListener('keydown', ({ key }) => {
    const open = Object.values(popUps).find((popUp) => !popUp.hidden);
    if (key === 'Escape') open?.querySelector<HTMLElement>('.close')?.click();
    if (open !== popUps.drawings) return;
    if (key === 'ArrowLeft') show(shown - 1);
    if (key === 'ArrowRight') show(shown + 1);
  });

  return {
    popUps,
    open() {
      const label = 'The art corner: a low table with crayons, two stools, an easel, and drawings on the wall.';
      void showStage(find('#art .window'), 'classroom', 'art', label);
    },
    /** Opens one pop-up, or closes them all. While one is open, nothing behind it can be pressed. */
    showPopUp(open: ArtPopUp | undefined, fromTheStart: boolean) {
      if (open === 'drawings' && fromTheStart) show(0);
      for (const [id, popUp] of Object.entries(popUps)) popUp.hidden = id !== open;
      page.inert = open !== undefined;
    },
  };
}
