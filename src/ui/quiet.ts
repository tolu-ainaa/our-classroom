import { hideCalmCorner } from '../content/content.ts';
import { CALM_CORNER } from '../content/places.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { find } from './dom.ts';
import { restStage, showStage } from './stage.ts';

export const QUIET_ADDRESS = '#calm';

/** What its page is called. In a classroom with no calm corner, it mustn't promise one. */
export const QUIET_NAME = hideCalmCorner ? 'Quiet' : CALM_CORNER.name;

/**
 * Sets up the "Quiet" button, which is on every page for pupils, and the calm corner it opens.
 * It is a link to another page, so leaving the old page is what stops any sound or movement.
 */
export function setUpQuiet() {
  const button = find<HTMLAnchorElement>('#quiet');
  button.href = QUIET_ADDRESS;
  find('#calm-name').textContent = QUIET_NAME;
  find('#calm').classList.toggle('no-corner', hideCalmCorner);
  for (const picture of document.querySelectorAll<HTMLImageElement>('.calm-symbol')) picture.src = symbolUrl('calm');

  return {
    button,
    open() {
      if (hideCalmCorner) return restStage(true); // the calm symbol is there instead
      const label = 'The calm corner: a soft tent with a beanbag, cushions and ear defenders.';
      void showStage(find('#calm .window'), 'classroom', 'calm', label);
    },
  };
}
