import { symbolUrl } from '../symbols/symbols.ts';
import { find } from './dom.ts';
import { showStage } from './stage.ts';

export const QUIET_ADDRESS = '#calm';

/**
 * Sets up the "Quiet" button, which is on every page for pupils, and the calm corner it opens.
 * It is a link to another page, so leaving the old page is what stops any sound or movement.
 */
export function setUpQuiet() {
  const button = find<HTMLAnchorElement>('#quiet');
  button.href = QUIET_ADDRESS;
  for (const picture of document.querySelectorAll<HTMLImageElement>('.calm-symbol')) picture.src = symbolUrl('calm');

  return {
    button,
    open() {
      const label = 'The calm corner: a soft tent with a beanbag, cushions and ear defenders.';
      void showStage(find('#calm .window'), 'classroom', 'calm', label);
    },
  };
}
