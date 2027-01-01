import { expect, test } from 'vitest';
import { wordsAfterName, wordsToSay } from './words.ts';

test.each([
  ['Bubble tube', 'Bubble tube. Press the button.', 'Press the button.'],
  ['My table', 'My table.', ''],
  ['My peg', 'Coat and bag here.', 'Coat and bag here.'],
  ['Toilet', 'Toilets are next door.', 'Toilets are next door.'],
  ['Sensory room', ' sensory room. Soft mats. ', 'Soft mats.'],
])('%s: "%s" shows "%s"', (name, words, shown) => {
  expect(wordsAfterName(name, words)).toBe(shown);
});

test.each([
  ['My peg', 'Coat and bag here.', 'My peg. Coat and bag here.'],
  ['Bubble tube', 'Bubble tube. Press the button.', 'Bubble tube. Press the button.'],
  ['Toilet', 'Toilet.', 'Toilet.'],
])('%s is read aloud without repeating itself', (name, words, said) => {
  expect(wordsToSay(name, words)).toBe(said);
});
