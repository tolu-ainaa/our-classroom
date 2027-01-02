import { places } from '../content/content.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { BASKETBALL_ADDRESS, setUpBasketball } from './basketball.ts';
import { setUpBubbleTube } from './bubble-tube.ts';
import { cornerInAddress, setUpCorners } from './corners.ts';
import { find } from './dom.ts';
import { MY_PICTURE_ADDRESS, setUpDraw } from './draw.ts';
import { setUpHearIt } from './hear-it.ts';
import { LOOKS, roomInAddress, setUpLook } from './look.ts';
import { MATCH_ADDRESS, setUpMatch } from './match.ts';
import { mediaInAddress, setUpPlaceMedia } from './place-media.ts';
import { setUpOneSwitch } from './one-switch.ts';
import { QUIET_ADDRESS, QUIET_NAME, setUpQuiet } from './quiet.ts';
import { SETTINGS_ADDRESS, setUpSettings } from './settings.ts';
import { restStage, showStage } from './stage.ts';
import { step } from './trail.ts';
import { setUpWalk, walkInAddress } from './walk.ts';
import { hasLongWord, wordsAfterName, wordsToSay } from './words.ts';

type Place = (typeof places)[number];

const pages = {
  board: find('#board'),
  place: find('#place'),
  look: find('#look'),
  walk: find('#walk'),
  calm: find('#calm'),
  art: find('#art'),
  sports: find('#sports'),
  'my-picture': find('#my-picture'),
  basketball: find('#basketball'),
  match: find('#match'),
};

/**
 * Shows the page named in the address: /#toilet is a place, /#look-classroom is a room, /#walk-classroom
 * is walking in it, /#calm, /#art and /#sports are corners, others such as /#drawings are pop-ups over a
 * corner, /#settings is a pop-up over the first page, /#pegs-photo is a pop-up over a place, /#my-picture is the classroom's whiteboard, /#basketball is the hoop, /#match is
 * the matching game, and anything else is the first page.
 */
export function startViews() {
  let place: Place | undefined;
  let trail: readonly string[] = []; // the pages open now, from the first to this one
  const settings = setUpSettings(); // first, so it can catch the key of a new switch
  const hearIt = setUpHearIt(() => (place ? wordsToSay(place.name, place.pupilWords) : ''));
  const look = setUpLook();
  const walk = setUpWalk();
  const quiet = setUpQuiet();
  const corners = setUpCorners();
  const draw = setUpDraw();
  const basketball = setUpBasketball();
  const match = setUpMatch();
  const tube = setUpBubbleTube();
  const placeMedia = setUpPlaceMedia();
  const oneSwitch = setUpOneSwitch();

  const show = () => {
    walk.close();
    tube.reset();
    hearIt.reset(); // whatever was being read belongs to the page somebody just left
    const room = roomInAddress(location.hash);
    const walkRoom = walkInAddress(location.hash);
    const media = mediaInAddress(location.hash);
    place = media?.place ?? places.find(({ id }) => `#${id}` === location.hash);

    const calm = location.hash === QUIET_ADDRESS;
    const setting = location.hash === SETTINGS_ADDRESS;
    const inCorner = cornerInAddress(location.hash);
    const popUp = inCorner?.popUp;
    const onBoard = location.hash === MY_PICTURE_ADDRESS;
    const atHoop = location.hash === BASKETBALL_ADDRESS;
    const matching = location.hash === MATCH_ADDRESS;
    const open = matching ? 'match' : onBoard ? 'my-picture' : atHoop ? 'basketball' : calm ? 'calm' : inCorner ? inCorner.corner : room ? 'look' : walkRoom ? 'walk' : place ? 'place' : 'board';
    const { trail: next, move, left } = step(trail, setting ? 'settings' : (popUp ?? media?.id ?? place?.id ?? open));
    trail = next;

    for (const [name, page] of Object.entries(pages)) page.hidden = name !== open;
    quiet.button.hidden = calm;
    corners.showPopUp(popUp, move !== 'back');
    placeMedia.showPopUp(media?.place);
    settings.showPopUp(setting);
    const corner = setting ? 'Settings' : calm ? QUIET_NAME : onBoard ? 'My picture' : atHoop ? 'Basketball' : matching ? 'Whiteboard' : inCorner?.name;
    const name = corner ?? (place?.name ?? (room ? LOOKS[room].name : walkRoom && `Walk in the ${LOOKS[walkRoom].name.toLowerCase()}`));
    document.title = name ? `${name}${media ? ` ${media.label.toLowerCase()}` : ''} – Our Classroom` : 'Our Classroom';
    if (move !== 'stay') window.scrollTo(0, 0);

    if (place) {
      fillPlace(place);
      placeMedia.fillButton(place);
      void showStage(find('#place .window'), place.room, place.id, `${place.name}, in the ${LOOKS[place.room].name.toLowerCase()}.`);
    } else if (room) {
      look.open(room, move === 'back' ? left : undefined);
    } else if (walkRoom) {
      walk.open(walkRoom);
    } else if (calm) {
      quiet.open();
    } else if (inCorner) {
      corners.open(inCorner.corner);
    } else if (onBoard) {
      draw.openBoard();
    } else if (atHoop) {
      basketball.open();
    } else if (matching) {
      void match.open(move !== 'back');
    } else {
      restStage();
    }

    oneSwitch.begin();
    if (move === 'stay') return; // the other room's button was pressed, so focus is already on it
    const page = setting ? settings.popUp : media ? placeMedia.popUp : popUp ? corners.popUps[popUp] : pages[open];
    // After Back, keyboard and switch users carry on from the button they pressed.
    const pressed = left === 'calm' ? quiet.button : page.querySelector<HTMLElement>(`:is(a[data-place="${left}"], a[href="#${left}"], [data-opens="${left}"]):not([hidden], :disabled)`);
    const target = (move === 'back' && pressed) || page.querySelector<HTMLElement>(':is(h1, h2)[tabindex]');
    const focus = () => {
      target?.focus({ preventScroll: true });
      if (target === pressed) target?.scrollIntoView({ block: 'nearest' }); // it may be lower down on a small phone
    };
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

  // Escape does the same as the Close or Back button on screen. A page behind a pop-up is inert, so it's left alone.
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.repeat) return;
    const backs = [...document.querySelectorAll<HTMLElement>('.back')];
    backs.find((back) => !back.closest('[hidden], [inert]'))?.click();
  });

  // Space presses a real button, but not a link. Ours look the same, so they should work the same.
  window.addEventListener('keydown', (event) => {
    const link = (event.target as Element).closest<HTMLElement>('a:is(.button, .back, .pin, .quiet, #open-settings)');
    if (event.key !== ' ' || !link) return;
    event.preventDefault(); // the space bar would scroll
    if (!event.repeat) link.click();
  });

  window.addEventListener('hashchange', show);
  show();
}

function fillPlace({ id, name, pupilWords, adultWords, symbol }: Place) {
  pages.place.dataset.place = id;
  for (const picture of document.querySelectorAll<HTMLImageElement>('.place-symbol')) picture.src = symbolUrl(symbol);
  find('#place-name').textContent = name;
  find('#place-name').classList.toggle('long', hasLongWord(name));
  const words = wordsAfterName(name, pupilWords);
  find('#place-words').textContent = words;
  find('#place-words').hidden = words === '';
  find('#place-adult-words').textContent = adultWords;
  find<HTMLDetailsElement>('#place-adults').open = false; // closed each time, so every page starts the same
}
