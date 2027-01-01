import { TUBE_COLOURS, YELLOW_BUTTON } from '../play/bubbles.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { find } from './dom.ts';
import { watchStage, withStage } from './stage.ts';

/** Sets up the buttons that work the bubble tube. They only show on its own page, over the picture. */
export function setUpBubbleTube() {
  const controls = find('#tube');
  const press = find<HTMLButtonElement>('#tube-press');
  const stop = find<HTMLButtonElement>('#tube-stop');
  const yellow = find('#tube-yellow');
  const message = find('#tube-message');
  find<HTMLImageElement>('#tube-stop img').src = symbolUrl('stop');
  let on = false;
  let colour = 0;

  const show = () => {
    find<HTMLImageElement>('#tube-press img').src = symbolUrl(on ? 'colour' : 'press');
    find('#tube-press span').textContent = on ? 'Colour' : 'Start';
    stop.hidden = !on;
  };
  const ask = (said: string) => {
    withStage((room) => room.runTube({ on, colour }));
    message.textContent = said;
    show();
  };

  const pressed = () => {
    colour = on ? (colour + 1) % TUBE_COLOURS.length : 0;
    on = true;
    ask(`${TUBE_COLOURS[colour]!.name} bubbles.`);
  };
  press.addEventListener('click', pressed);
  yellow.addEventListener('click', pressed); // pressing the 3D button itself works too
  stop.addEventListener('click', () => {
    on = false;
    ask('The bubbles stopped.');
    press.focus({ preventScroll: true }); // Stop has gone, so the keyboard needs a new place
  });

  // The buttons wait until the view stands still. They come after the words on the page, so the
  // keyboard reaches them in order, and are moved over the picture here.
  const picture = find('#place .window');
  watchStage((still, findPoint) => {
    controls.hidden = still?.spot !== 'bubble-tube';
    if (controls.hidden) return;
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = picture;
    Object.assign(controls.style, { left: `${offsetLeft}px`, top: `${offsetTop}px`, width: `${offsetWidth}px`, height: `${offsetHeight}px` });
    const { across, down } = findPoint(YELLOW_BUTTON);
    yellow.style.left = `${across * 100}%`;
    yellow.style.top = `${down * 100}%`;
  });

  return {
    /** Switches off, because somebody has gone to another page. The room does the same. */
    reset() {
      on = false;
      message.textContent = '';
      controls.hidden = true;
      show();
    },
  };
}
