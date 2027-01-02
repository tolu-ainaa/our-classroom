import { canBeSwitch, keyName, plainKey, readSettings } from '../content/settings.ts';
import { isPreview } from '../content/content.ts';
import type { Settings } from '../content/settings.ts';
import { find } from './dom.ts';

export const SETTINGS_ADDRESS = '#settings';

const SAVE_NAME = 'our-classroom-settings';
const root = document.documentElement;
const device = window.matchMedia('(prefers-reduced-motion: reduce)');
const watchers: (() => void)[] = [];

function load(): Settings {
  try {
    return readSettings(localStorage.getItem(SAVE_NAME));
  } catch {
    return readSettings(null); // saving is turned off
  }
}

let now = load();

export const settings = (): Readonly<Settings> => now;

/** True if a helper chose less movement, or the device already asks for it. */
export const wantsLessMovement = () => now.lessMovement || device.matches;

/** Calls back each time a setting changes. */
export function watchSettings(watch: () => void) {
  watchers.push(watch);
}

/** The style sheets follow these two. */
function dress() {
  root.classList.toggle('symbols-only', now.symbolsOnly);
  root.classList.toggle('less-movement', wantsLessMovement());
}

function change(part: Partial<Settings>) {
  now = { ...now, ...part };
  dress();
  for (const watch of watchers) watch();
  try {
    localStorage.setItem(SAVE_NAME, JSON.stringify(now));
  } catch {
    // Saving is turned off. The settings still work until the page closes.
  }
}

/** Sets up the "Settings" pop-up on the first page. Each change works at once, so there is nothing to save. */
export function setUpSettings() {
  const popUp = find(SETTINGS_ADDRESS);
  const board = find('#board');
  const inputs = [...popUp.querySelectorAll<HTMLInputElement>('input')];
  const keyButton = find<HTMLButtonElement>('#switch-key');
  const message = find('#settings-message');
  let asking = false; // waiting for somebody to press their switch
  let letGo: string | undefined;

  const show = () => {
    dress();
    for (const input of inputs) {
      const setting = input.name as keyof Settings;
      input.checked = String(setting === 'lessMovement' ? wantsLessMovement() : now[setting]) === input.value;
      if (setting === 'lessMovement') input.disabled = device.matches;
    }
    find('#device-note').hidden = !device.matches;
    keyButton.textContent = asking ? 'Press your switch now' : `${keyName(now.key)} – change`;
  };
  const ask = (wanted: boolean) => {
    asking = wanted;
    show();
  };

  for (const input of inputs) input.addEventListener('change', () => change({ [input.name]: JSON.parse(input.value) }));
  watchSettings(show);
  device.addEventListener?.('change', show);

  keyButton.addEventListener('click', () => ask(!asking));
  // These come before everything else that listens for keys, as views.ts sets this up first.
  window.addEventListener('keydown', (event) => {
    if (!asking) return;
    if (event.key === 'Tab') return ask(false);
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === 'Escape') return ask(false);
    if (event.repeat || !canBeSwitch(event.key)) return;
    asking = false;
    letGo = event.key;
    change({ key: plainKey(event.key) });
    message.textContent = `Your switch is ${keyName(now.key)}.`;
  }, true);
  window.addEventListener('keyup', (event) => {
    if (event.key !== letGo) return;
    letGo = undefined;
    event.preventDefault(); // or letting go of Space would press the button again
    event.stopImmediatePropagation();
  }, true);
  show();

  // Words can only be changed on the computer running the server, so there's no point offering it anywhere else.
  find('#open-teacher').hidden = isPreview || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

  return {
    popUp,
    /** Opens the pop-up over the first page, or closes it. */
    showPopUp(open: boolean) {
      popUp.hidden = !open;
      board.inert = open;
      message.textContent = '';
      ask(false);
    },
  };
}
