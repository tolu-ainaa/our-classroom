import { hideCalmCorner, isPreview, places } from '../content/content.ts';
import { withoutCalmCorner } from '../content/pictures.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { find } from './dom.ts';
import { lookAddress } from './look.ts';
import { hasLongWord } from './words.ts';

/** Fills the first page's buttons. They are links, so the phone's back button works. */
export function fillBoard() {
  find('#board .small-link').hidden = isPreview; // it leads out of the preview
  if (hideCalmCorner) {
    // The server has usually done this already, but a teacher's preview only exists in their browser.
    const wide = find<HTMLSourceElement>('.welcome source');
    const picture = find<HTMLImageElement>('.welcome picture img');
    wide.srcset = withoutCalmCorner(wide.srcset);
    picture.src = withoutCalmCorner(picture.getAttribute('src')!);
  }
  find<HTMLAnchorElement>('#look-around').href = lookAddress('classroom');
  find<HTMLImageElement>('#look-around img').src = symbolUrl('look');

  find('#places').append(
    ...places.map(({ id, name, symbol }) => {
      const picture = document.createElement('img');
      picture.src = symbolUrl(symbol);
      picture.alt = ''; // the name is written underneath

      const label = document.createElement('span');
      label.textContent = name;
      label.classList.toggle('long', hasLongWord(name));

      const button = document.createElement('a');
      button.className = 'button';
      button.href = `#${id}`;
      button.dataset.place = id;
      button.append(picture, label);

      const item = document.createElement('li');
      item.append(button);
      return item;
    }),
  );
}
