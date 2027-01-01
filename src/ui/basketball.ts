import type { Result, Throw } from '../play/throw.ts';
import { THROWS } from '../play/throw.ts';
import { find } from './dom.ts';
import { showStage, watchStage, withStage } from './stage.ts';
import { svgPart } from './svg.ts';

export const BASKETBALL_ADDRESS = '#basketball';

const NAMES: Record<Throw, string> = { small: 'Small', middle: 'Middle', big: 'Big' };
const PLACES = ['The ball is close.', 'The ball is further back.', 'The ball is far away.'];
const RESULTS: Record<Result, string> = { in: 'It went in!', short: 'Too small. Try again.', long: 'Too big. Try again.' };

/** A ball at the end of a small, middle or big curve. */
function drawThrow(size: Throw): SVGElement {
  const width = 26 + THROWS.indexOf(size) * 22;
  const top = 66 - width;
  const picture = svgPart('svg', { viewBox: '0 0 100 70', 'aria-hidden': 'true' });
  const left = 50 - width / 2;
  picture.append(
    svgPart('path', { d: `M${left} 60Q${50} ${top - 30} ${left + width} 52`, class: 'way' }),
    svgPart('circle', { cx: String(left + width), cy: '54', r: '10', class: 'way-ball' }),
  );
  return picture;
}

/** Sets up the basketball game. There is no timer and no score, and a miss just comes back. */
export function setUpBasketball() {
  const message = find('#basketball-message');
  const buttons = THROWS.map((size) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button';
    button.setAttribute('aria-label', `${NAMES[size]} throw`);
    const name = document.createElement('span');
    name.textContent = NAMES[size];
    button.append(drawThrow(size), name);
    button.addEventListener('click', () =>
      withStage((room) =>
        room.throwBall(size, {
          arrived: (result) => (message.textContent = RESULTS[result]),
          stopped: (result, spot) => {
            if (result === 'in') message.textContent = PLACES[spot]!;
          },
        }),
      ),
    );
    return button;
  });
  find('#throws').append(...buttons);

  // The ball can only be thrown while the camera is standing still in front of the hoop.
  let ready: boolean | undefined;
  const setReady = (now: boolean) => {
    if (now === ready) return;
    ready = now;
    for (const button of buttons) button.disabled = !now;
    if (now) withStage((room) => (message.textContent = PLACES[room.ballSpot()]!));
    else message.textContent = 'Getting the ball ready…';
  };
  watchStage((still) => setReady(still?.spot === 'basketball'));
  setReady(false);

  return {
    open() {
      void showStage(find('#basketball .window'), 'classroom', 'basketball', 'A basketball on a yellow mat, and a low hoop.');
    },
  };
}
