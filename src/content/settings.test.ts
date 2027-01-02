import { expect, test } from 'vitest';
import { DEFAULTS, SECONDS, canBeSwitch, keyName, readSettings } from './settings.ts';

test('saved settings come back the same', () => {
  const mine = { oneSwitch: true, seconds: 5, key: 'Enter', holdForQuiet: false, symbolsOnly: true, lessMovement: true };
  expect(readSettings(JSON.stringify(mine))).toEqual(mine);
  expect(readSettings(JSON.stringify(DEFAULTS))).toEqual(DEFAULTS);
});

test('nothing saved, or a damaged save, goes back to the start', () => {
  for (const saved of [null, '', '{', 'null', '7', '[]', '"on"', '{"seconds":"fast","key":7,"oneSwitch":"yes"}']) {
    expect(readSettings(saved)).toEqual(DEFAULTS);
  }
});

test('one damaged setting leaves the others alone', () => {
  expect(readSettings('{"seconds":0,"key":"Escape","symbolsOnly":true}')).toEqual({ ...DEFAULTS, symbolsOnly: true });
});

test('the keys that get people around can never be the switch', () => {
  for (const key of ['Tab', 'Escape', 'Shift', '']) expect(canBeSwitch(key)).toBe(false);
  for (const key of [' ', 'Enter', 'a', '1', 'F8', 'ArrowLeft']) expect(canBeSwitch(key)).toBe(true);
});

test('keys have names that people can read', () => {
  expect([' ', 'Enter', 'a', 'ArrowLeft', 'F8'].map(keyName)).toEqual(['Space', 'Enter', 'A', 'Arrow left', 'F8']);
});

test('the starting speed is one of the choices', () => expect(SECONDS).toContain(DEFAULTS.seconds));
