import { places } from '../content/content.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { find } from './dom.ts';
import { setUpHearIt } from './hear-it.ts';
import { LOOKS, roomInAddress, setUpLook } from './look.ts';
import { wordsAfterName, wordsToSay } from './words.ts';

type Place = (typeof places)[number];

const pages = { board: find('#board'), place: find('#place'), look: find('#look') };

/** Shows the page named in the address: /#toilet is a place, /#look-classroom is a room, anything else is the board. */
export function startViews() {
  let place: Place | undefined;
  let button: string | undefined; // the board button that leads to the open page
  let started = false;
  let cameFromBoard = false;
  const hearIt = setUpHearIt(() => (place ? wordsToSay(place.name, place.pupilWords) : ''));
  const look = setUpLook();

  const show = () => {
    hearIt.reset(); // whatever was being read belongs to the page somebody just left
    const last = button;
    const room = roomInAddress(location.hash);
    place = places.find(({ id }) => `#${id}` === location.hash);
    button = room ? 'look' : place?.id;

    // Moving between the two rooms stays on the same page, and keeps the same way back.
    const changingRoom = room !== undefined && last === 'look';
    if (!changingRoom) cameFromBoard = started && button !== undefined && last === undefined;
    started = true;

    pages.board.hidden = button !== undefined;
    pages.place.hidden = place === undefined;
    pages.look.hidden = room === undefined;
    const name = place?.name ?? (room && LOOKS[room].name);
    document.title = name ? `${name} – Our Classroom` : 'Our Classroom';
    if (!changingRoom) window.scrollTo(0, 0);

    if (room) look.open(room);
    else if (last === 'look') look.close();

    if (place) {
      fillPlace(place);
      find('#place-name').focus({ preventScroll: true });
    } else if (room) {
      if (!changingRoom) find('#look-name').focus({ preventScroll: true });
    } else if (last) {
      // Back on the board, keyboard and switch users carry on from the button they pressed.
      find(`.board .button[data-place="${last}"]`).focus({ preventScroll: true });
    }
  };

  // Go back to the board we came from, rather than on to a new copy of it. Otherwise the
  // phone's own back button would reopen the place somebody has just left.
  for (const back of document.querySelectorAll('.back')) {
    back.addEventListener('click', (event) => {
      if (!cameFromBoard) return; // opened straight from a shared link, so follow the link to the board
      event.preventDefault();
      history.back();
    });
  }

  window.addEventListener('hashchange', show);
  show();
}

function fillPlace({ id, name, pupilWords, adultWords, symbol }: Place) {
  pages.place.dataset.place = id;
  find<HTMLImageElement>('#place-symbol').src = symbolUrl(symbol);
  find('#place-name').textContent = name;
  const words = wordsAfterName(name, pupilWords);
  find('#place-words').textContent = words;
  find('#place-words').hidden = words === '';
  find('#place-adult-words').textContent = adultWords;
  find<HTMLDetailsElement>('#place-adults').open = false; // closed each time, so every page starts the same
}
