import { places } from '../content/content.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { find } from './dom.ts';
import { setUpHearIt } from './hear-it.ts';
import { wordsAfterName, wordsToSay } from './words.ts';

type Place = (typeof places)[number];

const board = find('#board');
const page = find('#place');

/** Shows the board or one place, based on the address: /#toilet is the toilet, anything else is the board. */
export function startViews() {
  let open: Place | undefined;
  let started = false;
  let cameFromBoard = false;
  const hearIt = setUpHearIt(() => (open ? wordsToSay(open.name, open.pupilWords) : ''));

  const show = () => {
    hearIt.reset(); // whatever was being read belongs to the page somebody just left
    const last = open;
    open = places.find(({ id }) => `#${id}` === location.hash);
    cameFromBoard = started && open !== undefined && last === undefined;
    started = true;
    board.hidden = open !== undefined;
    page.hidden = open === undefined;
    document.title = open ? `${open.name} – Our Classroom` : 'Our Classroom';
    window.scrollTo(0, 0);

    if (open) {
      fillPlace(open);
      find('#place-name').focus({ preventScroll: true });
    } else if (last) {
      // Back on the board, keyboard and switch users carry on from the button they pressed.
      find(`.button[data-place="${last.id}"]`).focus({ preventScroll: true });
    }
  };

  // Go back to the board we came from, rather than on to a new copy of it. Otherwise the
  // phone's own back button would reopen the place somebody has just left.
  find('.back').addEventListener('click', (event) => {
    if (!cameFromBoard) return; // opened straight from a shared link, so follow the link to the board
    event.preventDefault();
    history.back();
  });

  window.addEventListener('hashchange', show);
  show();
}

function fillPlace({ id, name, pupilWords, adultWords, symbol }: Place) {
  page.dataset.place = id;
  find<HTMLImageElement>('#place-symbol').src = symbolUrl(symbol);
  find('#place-name').textContent = name;
  const words = wordsAfterName(name, pupilWords);
  find('#place-words').textContent = words;
  find('#place-words').hidden = words === '';
  find('#place-adult-words').textContent = adultWords;
  find<HTMLDetailsElement>('#place-adults').open = false; // closed each time, so every page starts the same
}
