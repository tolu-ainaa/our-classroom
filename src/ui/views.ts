import { places } from '../content/content.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { ART_ADDRESS, ART_POP_UPS, popUpInAddress, setUpArt } from './art.ts';
import { find } from './dom.ts';
import { MY_PICTURE_ADDRESS, setUpDraw } from './draw.ts';
import { setUpHearIt } from './hear-it.ts';
import { LOOKS, roomInAddress, setUpLook } from './look.ts';
import { QUIET_ADDRESS, setUpQuiet } from './quiet.ts';
import { restStage, showStage } from './stage.ts';
import { step } from './trail.ts';
import { setUpWalk, walkInAddress } from './walk.ts';
import { wordsAfterName, wordsToSay } from './words.ts';

type Place = (typeof places)[number];

const pages = {
  board: find('#board'),
  place: find('#place'),
  look: find('#look'),
  walk: find('#walk'),
  calm: find('#calm'),
  art: find('#art'),
  'my-picture': find('#my-picture'),
};

/**
 * Shows the page named in the address: /#toilet is a place, /#look-classroom is a room, /#walk-classroom
 * is walking in it, /#calm and /#art are corners, /#drawings, /#colouring and /#draw are pop-ups over the
 * art corner, /#my-picture is the classroom's whiteboard, and anything else is the first page.
 */
export function startViews() {
  let place: Place | undefined;
  let trail: readonly string[] = []; // the pages open now, from the first to this one
  const hearIt = setUpHearIt(() => (place ? wordsToSay(place.name, place.pupilWords) : ''));
  const look = setUpLook();
  const walk = setUpWalk();
  const quiet = setUpQuiet();
  const art = setUpArt();
  const draw = setUpDraw();

  const show = () => {
    walk.close();
    hearIt.reset(); // whatever was being read belongs to the page somebody just left
    const room = roomInAddress(location.hash);
    const walkRoom = walkInAddress(location.hash);
    place = places.find(({ id }) => `#${id}` === location.hash);

    const calm = location.hash === QUIET_ADDRESS;
    const popUp = popUpInAddress(location.hash);
    const inArt = popUp !== undefined || location.hash === ART_ADDRESS;
    const onBoard = location.hash === MY_PICTURE_ADDRESS;
    const open = onBoard ? 'my-picture' : calm ? 'calm' : inArt ? 'art' : room ? 'look' : walkRoom ? 'walk' : place ? 'place' : 'board';
    const { trail: next, move, left } = step(trail, popUp ?? place?.id ?? open);
    trail = next;

    for (const [name, page] of Object.entries(pages)) page.hidden = name !== open;
    quiet.button.hidden = calm;
    art.showPopUp(popUp, move !== 'back');
    const corner = calm ? 'Calm corner' : popUp ? ART_POP_UPS[popUp] : inArt ? 'Art corner' : onBoard ? 'My picture' : undefined;
    const name = corner ?? (place?.name ?? (room ? LOOKS[room].name : walkRoom && `Walk in the ${LOOKS[walkRoom].name.toLowerCase()}`));
    document.title = name ? `${name} – Our Classroom` : 'Our Classroom';
    if (move !== 'stay') window.scrollTo(0, 0);

    if (place) {
      fillPlace(place);
      void showStage(find('#place .window'), place.room, place.id, `${place.name}, in the ${LOOKS[place.room].name.toLowerCase()}.`);
    } else if (room) {
      look.open(room, move === 'back' ? left : undefined);
    } else if (walkRoom) {
      walk.open(walkRoom);
    } else if (calm) {
      quiet.open();
    } else if (inArt) {
      art.open();
    } else if (onBoard) {
      draw.openBoard();
    } else {
      restStage();
    }

    if (move === 'stay') return; // the other room's button was pressed, so focus is already on it
    const page = popUp ? art.popUps[popUp] : pages[open];
    // After Back, keyboard and switch users carry on from the button they pressed.
    const pressed = left === 'calm' ? quiet.button : page.querySelector<HTMLElement>(`:is(a[data-place="${left}"], a[href="#${left}"], [data-opens="${left}"]):not([hidden], :disabled)`);
    const target = (move === 'back' && pressed) || page.querySelector<HTMLElement>(':is(h1, h2)[tabindex]');
    const focus = () => target?.focus({ preventScroll: true });
    // While a shared link is still loading, the browser would take the focus away again.
    if (document.readyState === 'complete') focus();
    else window.addEventListener('load', focus, { once: true });
  };

  // Go back to the page we came from, rather than on to a new copy of it. Otherwise the
  // phone's own back button would reopen the page somebody has just left.
  for (const back of document.querySelectorAll('.back')) {
    back.addEventListener('click', (event) => {
      if (trail.length < 2) return; // opened straight from a shared link, so follow the link
      event.preventDefault();
      history.back();
    });
  }

  window.addEventListener('hashchange', show);
  show();
}

function fillPlace({ id, name, pupilWords, adultWords, symbol }: Place) {
  pages.place.dataset.place = id;
  for (const picture of document.querySelectorAll<HTMLImageElement>('.place-symbol')) picture.src = symbolUrl(symbol);
  find('#place-name').textContent = name;
  const words = wordsAfterName(name, pupilWords);
  find('#place-words').textContent = words;
  find('#place-words').hidden = words === '';
  find('#place-adult-words').textContent = adultWords;
  find<HTMLDetailsElement>('#place-adults').open = false; // closed each time, so every page starts the same
}
