import { createScanner } from '../play/scan.ts';
import { plainKey } from '../content/settings.ts';
import { find } from './dom.ts';
import { settings, watchSettings } from './settings.ts';
import { isArriving } from './stage.ts';

const stepMs = () => settings().seconds * 1000; // how long each choice stays lit
const firstMs = () => stepMs() * 1.5; // longer for the first, so there is time to get ready
const GUARD_MS = 400; // a shaky press often counts twice, so the second one is ignored
const HOLD_MS = 1500; // long enough that a slow press isn't a hold. one-switch.css shows it filling up
const LONGEST_WAIT = 8000; // for the camera to get there, as a slow phone may take a while to open the room

/** Everything a pupil can press. What helpers use is left out, so each round is shorter. */
const CHOICES = 'a:is(.button, .back, .pin, .quiet), button, input[type="radio"]:not(:checked), .shape, [data-group]';

const groupOf = (choice: Element) => choice.parentElement?.closest<HTMLElement>('[data-group]') ?? undefined;
const isShown = (choice: Element) =>
  choice.getClientRects().length > 0 && getComputedStyle(choice).visibility !== 'hidden' && !choice.closest('[inert], :disabled, .for-helpers');

/** A radio button is invisible, so its label lights up instead. */
const faceOf = (choice: HTMLElement) => choice.closest<HTMLElement>('label') ?? choice;

/**
 * Sets up using everything with one switch. Switches for iPads and computers act as a keyboard. Ours is
 * the space bar, until a helper picks another key. Choices light up in turn, and the switch picks the one that is lit.
 */
export function setUpOneSwitch() {
  const root = document.documentElement;
  let on = false;
  let timer: number | undefined;
  let lastPress = 0;
  let lit: HTMLElement | undefined;
  let open: HTMLElement | undefined;
  let holding: number | undefined; // the timer, while the switch is held down

  const scanner = createScanner<HTMLElement>({
    choices: (group) =>
      [...(group ?? document).querySelectorAll<HTMLElement>(CHOICES)].filter((choice) => groupOf(choice) === group && (group ? !choice.closest(':disabled') : isShown(choice))),
    isGroup: (choice) => 'group' in choice.dataset,
    // The same as Tab: the button that was pressed last, or whatever comes after the page's name.
    first: (choices) => {
      const from = document.activeElement;
      if (from === null || from === document.body) return choices.find((choice) => !choice.matches('.quiet, .back')) ?? choices[0];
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
      wait(stepMs());
    }, ms);
  };
  const start = () => {
    scanner.start();
    wait(firstMs());
  };
  /** The switch was let go, or something else happened first. True if it was being held. */
  const endHold = () => {
    const was = holding !== undefined;
    window.clearTimeout(holding);
    holding = undefined;
    root.classList.remove('holding');
    return was;
  };
  const rest = () => {
    endHold();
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

  const press = () => {
    lastPress = performance.now();
    if (scanner.isResting()) return start(); // also when somebody doesn't want to wait for the camera
    scanner.press();
    wait(stepMs());
  };

  /** A hold can only be told from a press by waiting, so the press counts when the switch is let go. The light waits too. */
  const pressDown = () => {
    if (performance.now() - lastPress < GUARD_MS) return;
    const quiet = find('#quiet');
    if (!settings().holdForQuiet || quiet.hidden) return press();
    window.clearTimeout(timer);
    root.classList.add('holding');
    holding = window.setTimeout(() => {
      rest();
      quiet.click();
    }, HOLD_MS);
  };

  const onKey = (event: KeyboardEvent) => {
    if (!on) return;
    // Somebody is helping with a keyboard, so let them see their own place instead.
    if (event.type === 'keydown' && event.key === 'Tab') rest();
    if (plainKey(event.key) !== settings().key || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    event.stopImmediatePropagation(); // or the button that has the keyboard's place would be pressed too
    if (event.type === 'keydown' && !event.repeat) pressDown();
    if (event.type === 'keyup' && endHold()) press();
  };
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);

  window.addEventListener('blur', () => {
    if (endHold()) wait(stepMs()); // nobody will say when the switch was let go
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? rest() : begin()));

  const turn = () => {
    on = settings().oneSwitch;
    root.classList.toggle('one-switch', on);
  };
  turn();
  watchSettings(() => {
    const was = on;
    turn();
    if (on !== was) begin();
    else wait(stepMs()); // a new speed works at once
  });

  return { begin };
}
