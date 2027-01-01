import { createScanner } from '../play/scan.ts';
import { find } from './dom.ts';
import { isArriving } from './stage.ts';

const SAVE_NAME = 'our-classroom-one-switch';
const STEP_MS = 2000; // how long each choice stays lit
const FIRST_MS = 3000; // longer for the first, so there is time to get ready
const GUARD_MS = 400; // a shaky press often counts twice, so the second one is ignored
const LONGEST_WAIT = 8000; // for the camera to get there, as a slow phone may take a while to open the room

/** Everything a pupil can press. The links for grown-ups are left out, so each round is shorter. */
const CHOICES = 'a:is(.button, .back, .pin, .quiet), button:not(.for-helpers), input[type="radio"]:not(:checked), .shape, [data-group]';

const groupOf = (choice: Element) => choice.parentElement?.closest<HTMLElement>('[data-group]') ?? undefined;
const isShown = (choice: Element) =>
  choice.getClientRects().length > 0 && getComputedStyle(choice).visibility !== 'hidden' && !choice.closest('[inert], :disabled');

/** A radio button is invisible, so its label lights up instead. */
const faceOf = (choice: HTMLElement) => choice.closest<HTMLElement>('label') ?? choice;

/**
 * Sets up using everything with one switch. Switches for iPads and computers act as a keyboard, and ours is
 * the space bar. Choices light up in turn, and the switch picks the one that is lit.
 */
export function setUpOneSwitch() {
  const root = document.documentElement;
  const button = find<HTMLButtonElement>('#one-switch');
  let on = false;
  let timer: number | undefined;
  let lastPress = 0;
  let lit: HTMLElement | undefined;
  let open: HTMLElement | undefined;

  const scanner = createScanner<HTMLElement>({
    choices: (group) =>
      [...(group ?? document).querySelectorAll<HTMLElement>(CHOICES)].filter((choice) => groupOf(choice) === group && (group ? !choice.closest(':disabled') : isShown(choice))),
    isGroup: (choice) => 'group' in choice.dataset,
    // The same as Tab: the button that was pressed last, or whatever comes after the page's name.
    first: (choices) => {
      const from = document.activeElement;
      if (from === null || from === document.body || from === button) return choices.find((choice) => !choice.matches('.quiet, .back')) ?? choices[0];
      const isAfter = (choice: Element) => choice === from || from.compareDocumentPosition(choice) & Node.DOCUMENT_POSITION_FOLLOWING;
      return choices.find(isAfter) ?? choices[0];
    },
    light: (choice, group) => {
      if (group !== open) {
        open?.classList.remove('open');
        group?.classList.add('open');
        open = group;
      }
      lit?.classList.remove('lit');
      lit = choice && faceOf(choice);
      lit?.classList.add('lit');
      root.classList.toggle('scanning', lit !== undefined);
      lit?.dispatchEvent(new Event('lit', { bubbles: true }));
      lit?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    },
    pick: (choice) => {
      if (choice.tabIndex >= 0) choice.focus({ preventScroll: true }); // so that Back can come back to it
      choice.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); // shapes have no click() of their own
      return choice.matches('input');
    },
  });

  const wait = (ms: number) => {
    window.clearTimeout(timer);
    if (scanner.isResting()) return;
    timer = window.setTimeout(() => {
      // While a voice or a video plays, the light stays on its Stop or Pause button.
      if (!lit?.matches('.playing')) scanner.tick();
      wait(STEP_MS);
    }, ms);
  };
  const start = () => {
    scanner.start();
    wait(FIRST_MS);
  };
  const rest = () => {
    window.clearTimeout(timer);
    scanner.rest();
  };

  /** Starts again on a new page. Waits for the camera, so only one thing moves at a time. */
  const begin = () => {
    rest();
    if (!on || !find('#calm').hidden) return; // the calm corner stays still until somebody presses
    const since = performance.now();
    const check = () => {
      if (isArriving() && performance.now() - since < LONGEST_WAIT) timer = window.setTimeout(check, 200);
      else start();
    };
    timer = window.setTimeout(check, GUARD_MS);
  };

  const turn = (wanted: boolean) => {
    on = wanted;
    root.classList.toggle('one-switch', on);
    button.textContent = on ? 'Turn one switch off' : 'Use one switch';
    begin();
  };

  const press = () => {
    const now = performance.now();
    if (now - lastPress < GUARD_MS) return;
    lastPress = now;
    if (scanner.isResting()) return start(); // also when somebody doesn't want to wait for the camera
    scanner.press();
    wait(STEP_MS);
  };

  const onSpace = (event: KeyboardEvent) => {
    if (!on) return;
    // Somebody is helping with a keyboard, so let them see their own place instead.
    if (event.type === 'keydown' && event.key === 'Tab') rest();
    if (event.key !== ' ') return;
    event.preventDefault();
    event.stopImmediatePropagation(); // or the button that has the keyboard's place would be pressed too
    if (event.type === 'keydown' && !event.repeat) press();
  };
  window.addEventListener('keydown', onSpace, true);
  window.addEventListener('keyup', onSpace, true);

  document.addEventListener('visibilitychange', () => (document.hidden ? rest() : begin()));

  button.addEventListener('click', () => {
    turn(!on);
    try {
      localStorage.setItem(SAVE_NAME, on ? 'on' : 'off');
    } catch {
      // Saving is turned off. It still works until the page closes.
    }
  });

  return {
    begin,
    /** Turns it on if it was on last time. */
    start() {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem(SAVE_NAME);
      } catch {
        // Saving is turned off, so it starts as off.
      }
      turn(saved === 'on');
    },
  };
}
