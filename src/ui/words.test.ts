import { expect, test } from 'vitest';
import { wordsAfterName } from './words.ts';

test.each([
  ['Bubble tube', 'Bubble tube. Press the button.', 'Press the button.'],
  ['My table', 'My table.', ''],
  ['My peg', 'Coat and bag here.', 'Coat and bag here.'],
  ['Toilet', 'Toilets are next door.', 'Toilets are next door.'],
  ['Sensory room', ' sensory room. Soft mats. ', 'Soft mats.'],
])('%s: "%s" shows "%s"', (name, words, shown) => {
  expect(wordsAfterName(name, words)).toBe(shown);
});
