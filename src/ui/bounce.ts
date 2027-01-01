import { BALLS } from '../content/balls.ts';
import { RESTING, TOP, isResting, move, push } from '../play/bounce.ts';
import { find } from './dom.ts';
import { svgPart } from './svg.ts';

const FLOOR = 208; // the middle of a ball on the floor, in the picture's own units
const METRE = 130;
const heightToY = (height: number) => FLOOR - height * METRE;

const lessMovement = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Draws a ball with its middle at 0, 0. */
function drawBall({ colour, parts }: (typeof BALLS)[number]): SVGElement {
  const ball = svgPart('g', { class: 'ball' });
  ball.append(
    svgPart('circle', { r: '48', fill: colour }),
    ...parts.map((part) => svgPart('path', { d: part.path, fill: part.colour })),
    svgPart('circle', { r: '48', fill: 'none' }),
  );
  return ball;
}

/** Sets up the bouncing ball. It moves only when somebody presses, and always comes to rest by itself. */
export function setUpBounce(popUp: HTMLElement) {
  const picture = find('#bounce-picture');
  const message = find('#bounce-message');
  const svg = svgPart('svg', { viewBox: '0 0 400 300' });
  const shadow = svgPart('ellipse', { cx: '200', cy: '252', rx: '40', ry: '8', class: 'shadow' });
  const place = svgPart('g', {});
  const trail = svgPart('g', { class: 'trail' }); // shows the bounce without moving, for people who need that
  svg.append(svgPart('path', { d: 'M0 236H400V300H0Z', class: 'floor' }), shadow, trail, place);
  picture.append(svg);

  let ball = RESTING;
  let moving = false;
  let hideTrail: number | undefined;

  const show = () => {
    place.setAttribute('transform', `translate(200 ${heightToY(ball.height)}) scale(0.9)`);
    shadow.setAttribute('transform', `translate(200 252) scale(${1 - ball.height * 0.4}) translate(-200 -252)`);
  };

  const stop = () => {
    ball = RESTING;
    window.clearTimeout(hideTrail);
    svg.classList.remove('pushed');
    show();
  };

  const run = () => {
    if (moving) return;
    moving = true;
    let last: number | undefined;
    const step = (now: number) => {
      if (popUp.hidden) {
        ball = RESTING; // somebody closed it, or pressed "Quiet"
        message.textContent = '';
      }
      // After a pause, such as another app in front, carry on rather than jump ahead.
      ball = move(ball, Math.min((now - (last ?? now)) / 1000, 0.1));
      last = now;
      show();
      moving = !isResting(ball);
      if (moving) requestAnimationFrame(step);
      else if (!popUp.hidden) message.textContent = 'The ball stopped.';
    };
    requestAnimationFrame(step);
  };

  const bounce = () => {
    message.textContent = 'The ball is bouncing.';
    if (!lessMovement.matches) {
      ball = push(ball);
      run();
      return;
    }
    window.clearTimeout(hideTrail);
    svg.classList.add('pushed');
    hideTrail = window.setTimeout(() => {
      stop();
      message.textContent = 'The ball stopped.';
    }, 2500);
  };

  const pick = (chosen: (typeof BALLS)[number]) => {
    place.replaceChildren(drawBall(chosen));
    trail.replaceChildren(
      ...[TOP, TOP * 0.66, TOP * 0.33].map((height) => {
        const copy = svgPart('g', { transform: `translate(200 ${heightToY(height)}) scale(0.9)` });
        copy.append(drawBall(chosen));
        return copy;
      }),
    );
  };

  for (const choice of BALLS) {
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'ball';
    input.checked = choice === BALLS[0];
    input.autocomplete = 'off';
    input.addEventListener('change', () => pick(choice));
    const small = svgPart('svg', { viewBox: '-51 -51 102 102', 'aria-hidden': 'true' });
    small.append(drawBall(choice));
    const label = document.createElement('label');
    label.className = 'crayon';
    label.append(input, small, choice.name);
    find('#balls').append(label);
  }
  find('#bounce-it').addEventListener('click', bounce);
  picture.addEventListener('click', bounce); // pressing the ball itself works too
  pick(BALLS[0]);
  stop();

  return {
    /** Puts the ball back on the floor, ready for the next visit. */
    start() {
      stop();
      message.textContent = '';
    },
  };
}
