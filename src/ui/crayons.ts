import { CRAYONS } from '../content/colouring.ts';
import type { CrayonId } from '../content/colouring.ts';
import { svgPart } from './svg.ts';

/** The crayon that is ready to use, so drawing works before anybody picks one. */
export const FIRST_CRAYON: CrayonId = 'red';

/** Fills a box with crayons to pick from. `group` keeps each box's choice apart from the others. */
export function fillCrayons(box: HTMLElement, group: string, pick: (crayon: CrayonId) => void) {
  for (const { id, name, colour } of CRAYONS) {
    const choice = document.createElement('input');
    choice.type = 'radio';
    choice.name = group;
    choice.checked = id === FIRST_CRAYON;
    choice.addEventListener('change', () => pick(id));
    const picture = svgPart('svg', { viewBox: '0 0 26 46', 'aria-hidden': 'true' });
    picture.append(
      svgPart('path', { d: 'M9 2h8l2 9h4v33H3V11h4z', fill: colour }), // a blunt tip on a fat stick
      svgPart('path', { d: 'M3 18h20M3 37h20' }), // the paper wrapper
    );
    const label = document.createElement('label');
    label.className = 'crayon';
    label.style.setProperty('--crayon', colour);
    label.append(choice, picture, name);
    box.append(label);
  }
}
