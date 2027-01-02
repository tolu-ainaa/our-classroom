import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { checkContent, type ClassroomContent } from '../content/check.ts';
import { isSamePlace, partFor, tidy, withChanges, wordsOf } from './words-form.ts';

const content: ClassroomContent = JSON.parse(readFileSync('content/classroom.json', 'utf8'));
const { pegs, table } = content.places;

test('opening a place and saving it unchanged changes nothing', () => {
  for (const id of ['pegs', 'table', 'toilet', 'sensory-room', 'bubble-tube'] as const) {
    expect(withChanges(content, id, wordsOf(content.places[id]), content.places[id])).toEqual(content);
  }
});

test('only one place changes', () => {
  const changed = withChanges(content, 'pegs', { ...wordsOf(pegs), name: 'Your peg', description: 'Pegs.' }, { ...pegs, symbol: 'bag' });
  expect(changed.places.pegs).toMatchObject({ name: 'Your peg', symbol: 'bag', media: { file: '/media/pegs.jpg', description: 'Pegs.' } });
  expect({ ...changed.places, pegs }).toEqual(content.places);
  expect(content.places.pegs.name).toBe('My peg'); // the original is left alone
});

test('a photo can be added, swapped for a video, or taken away', () => {
  const photo = { kind: 'photo', file: '/media/abc.jpg' } as const;
  const words = { ...wordsOf(table), description: 'A round table.' };
  const added = withChanges(content, 'table', words, { symbol: 'table', media: photo });
  expect(added.places.table.media).toEqual({ ...photo, description: 'A round table.' });
  expect(checkContent(added)).toEqual([]);
  expect(withChanges(content, 'pegs', wordsOf(pegs), { symbol: 'coat', media: null }).places.pegs.media).toBeNull();
});

test('a real change is told apart from no change', () => {
  const same = withChanges(content, 'pegs', { ...wordsOf(pegs), name: ' My peg ' }, pegs).places.pegs;
  expect(isSamePlace(same, pegs)).toBe(true);
  expect(isSamePlace({ ...pegs, symbol: 'bag' }, pegs)).toBe(false);
  expect(isSamePlace({ ...pegs, media: null }, pegs)).toBe(false);
  expect(isSamePlace({ ...pegs, adultWords: 'Hello' }, pegs)).toBe(false);
});

test('stray spaces and new lines are tidied', () => {
  expect(tidy('  Sit \n\n here. ')).toBe('Sit here.');
});

test('each problem goes beside its own part of the form', () => {
  const words = { name: ' ', pupilWords: 'Hello', adultWords: 'a'.repeat(241), description: '' };
  const problems = checkContent(withChanges(content, 'pegs', words, { symbol: 'coat', media: { kind: 'photo', file: '/nowhere' } }));
  expect(problems.map((problem) => partFor(problem, 'pegs'))).toEqual(['name', 'adultWords', 'file', 'description']);
  expect(partFor({ place: 'pegs', field: 'symbol', message: '' }, 'pegs')).toBe('symbol');
  expect(partFor({ place: 'table', field: 'name', message: '' }, 'pegs')).toBeUndefined();
  expect(partFor({ message: '' }, 'pegs')).toBeUndefined();
});
