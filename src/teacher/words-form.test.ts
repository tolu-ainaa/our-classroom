import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { checkContent, type ClassroomContent } from '../content/check.ts';
import { boxFor, tidy, withWords, wordsOf } from './words-form.ts';

const content: ClassroomContent = JSON.parse(readFileSync('content/classroom.json', 'utf8'));

test('opening a place and saving it unchanged changes nothing', () => {
  for (const id of ['pegs', 'table', 'toilet', 'sensory-room', 'bubble-tube'] as const) {
    expect(withWords(content, id, wordsOf(content.places[id]))).toEqual(content);
  }
});

test('only the words of one place change', () => {
  const changed = withWords(content, 'pegs', { ...wordsOf(content.places.pegs), name: 'Your peg', description: 'Pegs.' });
  expect(changed.places.pegs).toMatchObject({ name: 'Your peg', symbol: 'coat', media: { file: '/media/pegs.jpg', description: 'Pegs.' } });
  expect({ ...changed.places, pegs: content.places.pegs }).toEqual(content.places);
  expect(content.places.pegs.name).toBe('My peg'); // the original is left alone
});

test('a place with no photo does not gain one', () => {
  expect(withWords(content, 'table', { ...wordsOf(content.places.table), description: 'Hello' }).places.table.media).toBeNull();
});

test('stray spaces and new lines are tidied', () => {
  expect(tidy('  Sit \n\n here. ')).toBe('Sit here.');
});

test('each problem goes beside its own box', () => {
  const words = { name: ' ', pupilWords: 'Hello', adultWords: 'a'.repeat(241), description: '' };
  const problems = checkContent(withWords(content, 'pegs', words));
  expect(problems.map((problem) => boxFor(problem, 'pegs'))).toEqual(['name', 'adultWords', 'description']);
  expect(boxFor({ place: 'table', field: 'name', message: '' }, 'pegs')).toBeUndefined();
  expect(boxFor({ message: '' }, 'pegs')).toBeUndefined();
});
