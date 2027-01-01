import { DRAWINGS, drawingUrl } from '../content/drawings.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { find } from './dom.ts';
import { showStage } from './stage.ts';

export const ART_ADDRESS = '#art';
export const DRAWINGS_ADDRESS = '#drawings';

/** Sets up the art corner's page, and its pop-up of drawings to look through one at a time. */
export function setUpArt() {
  const page = find('#art');
  const popUp = find('#drawings');
  const picture = find<HTMLImageElement>('#drawing');
  const close = find<HTMLAnchorElement>('#drawings .close');
  let shown = 0;

  for (const symbol of page.querySelectorAll<HTMLImageElement>('.art-symbol')) symbol.src = symbolUrl('crayons');
  find<HTMLImageElement>('#art-drawings img').src = drawingUrl('rainbow');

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
    if (popUp.hidden) return;
    if (key === 'Escape') close.click();
    if (key === 'ArrowLeft') show(shown - 1);
    if (key === 'ArrowRight') show(shown + 1);
  });

  return {
    popUp,
    open() {
      const label = 'The art corner: a low table with crayons, two stools, an easel, and drawings on the wall.';
      void showStage(find('#art .window'), 'classroom', 'art', label);
    },
    /** Opens or closes the pop-up. While it is open, nothing behind it can be pressed. */
    showDrawings(open: boolean, fromTheStart: boolean) {
      if (open && fromTheStart) show(0);
      popUp.hidden = !open;
      page.inert = open;
    },
  };
}
