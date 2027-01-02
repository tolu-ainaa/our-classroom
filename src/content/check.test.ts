import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { isInsideRoom } from '../rooms.ts';
import { checkContent, LIMITS, parseContent } from './check.ts';
import { PLACES } from './places.ts';

const text = readFileSync('content/classroom.json', 'utf8');

/** The real content with one thing changed. */
function changed(change: (places: any) => void) {
  const content = JSON.parse(text);
  change(content.places);
  return checkContent(content);
}

test('the real words have no mistakes', () => {
  expect(checkContent(JSON.parse(text))).toEqual([]);
});

test.each(PLACES)('$id is inside its room', ({ room, position }) => {
  expect(isInsideRoom(room, position)).toBe(true);
});

test.each([
  ['missing', (p: any) => delete p.table.pupilWords, 'This is missing. Add some words.'],
  ['blank', (p: any) => (p.table.pupilWords = '  '), 'This is empty. Add some words.'],
  ['not text', (p: any) => (p.table.pupilWords = 5), 'This must be words inside "quotation marks".'],
  ['too long', (p: any) => (p.table.pupilWords = 'a'.repeat(61)), 'This is 61 characters long. Keep it to 60 or fewer.'],
])('words that are %s are explained', (_name, change, message) => {
  expect(changed(change)).toEqual([{ place: 'table', field: 'pupilWords', message }]);
});

test('words exactly at the limit are allowed', () => {
  expect(changed((p) => (p.table.pupilWords = 'a'.repeat(LIMITS.pupilWords)))).toEqual([]);
});

test('a name with one very long word is refused, as it would not fit on a button', () => {
  const message = '"Physiotherapist" is too long to fit on a button. Use words of 10 letters or fewer.';
  expect(changed((p) => (p.pegs.name = 'Physiotherapist'))).toEqual([{ place: 'pegs', field: 'name', message }]);
  expect(changed((p) => (p.pegs.name = 'Our playground'))).toEqual([]);
});

test('a symbol we do not have is reported', () => {
  const message = 'There is no symbol called "cot". The symbols page shows the ones to choose from.';
  expect(changed((p) => (p.pegs.symbol = 'cot'))).toEqual([{ place: 'pegs', field: 'symbol', message }]);
});

test("a teacher's own symbol is allowed, but only from our media folder", () => {
  expect(changed((p) => (p.pegs.symbol = '/media/abc.jpg'))).toEqual([]);
  expect(changed((p) => (p.pegs.symbol = 'https://example.com/a.jpg'))).toHaveLength(1);
});

test('a video cannot be used as a photo', () => {
  expect(changed((p) => (p.pegs.media.file = '/media/sensory-room.mp4'))).toHaveLength(1);
});

test('a missing place is reported', () => {
  expect(changed((p) => delete p.toilet)).toEqual([{ place: 'toilet', message: 'This place is missing. Pupils need all five.' }]);
});

test('a misspelt place or field is reported', () => {
  const problems = changed((p) => {
    p.toilets = p.toilet;
    p.table.pupilWord = 'Hello';
  });
  expect(problems.map(({ place, field }) => [place, field])).toEqual([['toilets', undefined], ['table', 'pupilWord']]);
});

test('a photo needs a description, and a kind we know', () => {
  const problems = changed((p) => (p.pegs.media = { kind: 'song', file: null, description: '' }));
  expect(problems.map(({ field }) => field)).toEqual(['media.kind', 'media.description']);
});

test.each(['https://example.com/a.jpg', '//example.com/a.jpg', 'javascript:alert(1)', '/media/../secret.txt'])('%s is refused as a photo', (file) => {
  expect(changed((p) => (p.pegs.media.file = file))).toEqual([
    { place: 'pegs', field: 'media.file', message: 'This must be a jpg file in the media folder, such as /media/pegs.jpg.' },
  ]);
});

test('every mistake is listed at once, with where it is', () => {
  const content = JSON.parse(text);
  content.places.pegs.name = '';
  content.places.toilet.symbol = '';
  expect(() => parseContent(JSON.stringify(content))).toThrow(
    /2 things to fix[^]*pegs > name: This is empty[^]*toilet > symbol: This is empty/,
  );
});

test('a broken file says which line to look at', () => {
  const broken = text.replace('"name": "My peg",', '"name": "My peg"');
  expect(() => parseContent(broken)).toThrow(/near line 6 for a missing comma/);
});

test.each(['null', '[]', '{}', '{"version": 1, "places": []}'])('%s is refused without crashing', (bad) => {
  expect(() => parseContent(bad)).toThrow(/list of places is missing/);
});

test('a classroom can have no calm corner, and nothing but true will do', () => {
  const content = JSON.parse(text);
  expect(checkContent({ ...content, hideCalmCorner: true })).toEqual([]);
  expect(checkContent({ ...content, hideCalmCorner: 'yes' })).toEqual([{ field: 'hideCalmCorner', message: 'This must be true, or left out.' }]);
});
