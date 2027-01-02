import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { openStore } from './store.ts';

const FIRST = 'content/classroom.json';
let folder: string;
beforeEach(() => void (folder = mkdtempSync(join(tmpdir(), 'our-classroom-'))));
afterEach(() => rmSync(folder, { recursive: true }));

/** The first words, with the table's sentence changed. */
function words(sentence: string) {
  const content = JSON.parse(readFileSync(FIRST, 'utf8'));
  content.places.table.pupilWords = sentence;
  return content;
}
const sentence = (store: ReturnType<typeof openStore>) => store.latest().content.places.table.pupilWords;

test('before anything is saved, the first words are used', () => {
  const store = openStore(join(folder, 'not-made-yet'), FIRST);
  expect(store.latest()).toMatchObject({ number: 0, savedAt: null });
  expect(store.list()).toEqual([{ number: 0, savedAt: null, changed: [] }]);
});

test('a saved change survives a restart, and older versions are kept', () => {
  const before = openStore(folder, FIRST);
  before.save(words('One.'), 0);
  before.save(words('Two.'), 1);

  const after = openStore(folder, FIRST);
  expect(sentence(after)).toBe('Two.');
  expect(after.list().map(({ number, changed }) => [number, changed])).toEqual([[2, ['My table']], [1, ['My table']], [0, []]]);
  expect(after.read(1)?.content.places.table.pupilWords).toBe('One.');
  expect(readdirSync(folder).sort()).toEqual(['0001.json', '0002.json']); // no spare files left behind
});

test('a broken change is refused and nothing is written', () => {
  const store = openStore(folder, FIRST);
  expect(store.save(words(''), 0)).toEqual({
    refused: 'mistakes',
    problems: [{ place: 'table', field: 'pupilWords', message: 'This is empty. Add some words.' }],
  });
  expect(store.save(null, 0)).toMatchObject({ refused: 'mistakes' });
  expect(readdirSync(folder)).toEqual([]);
});

test('a change to an out-of-date version is refused', () => {
  const store = openStore(folder, FIRST);
  store.save(words('One.'), 0);
  expect(store.save(words('Two.'), 0)).toEqual({ refused: 'out-of-date' });
  expect(store.save(words('Two.'), undefined)).toEqual({ refused: 'out-of-date' });
  expect(sentence(store)).toBe('One.');
});

test('putting an older version back makes a new one, so nothing is lost', () => {
  const store = openStore(folder, FIRST);
  store.save(words('One.'), 0);
  store.save(store.read(0)!.content, 1);
  expect(store.latest()).toMatchObject({ number: 2, content: store.read(0)!.content });
  expect(store.list()).toHaveLength(3);
});

test('saving the same words twice makes one version', () => {
  const store = openStore(folder, FIRST);
  store.save(words('One.'), 0);
  expect(store.save(words('One.'), 0)).toMatchObject({ saved: { number: 1 } });
  expect(store.list()).toHaveLength(2);
});

test('only the words are kept', () => {
  const store = openStore(folder, FIRST);
  store.save({ ...words('One.'), extra: 'x' }, 0);
  expect(Object.keys(store.latest().content)).toEqual(['version', 'places']);
});

test.each(['{"savedAt": "20', '{"savedAt": "2027-01-01", "content": {}}', ''])('a damaged file (%s) means going back one, and is never written over', (damage) => {
  const warn = vi.fn();
  const store = openStore(folder, FIRST, undefined, warn);
  store.save(words('One.'), 0);
  writeFileSync(join(folder, '0002.json'), damage);
  expect(sentence(store)).toBe('One.');
  store.latest();
  expect(warn).toHaveBeenCalledTimes(1);

  expect(store.save(words('Three.'), 1)).toMatchObject({ saved: { number: 3 } });
  expect(readFileSync(join(folder, '0002.json'), 'utf8')).toBe(damage);
});

test('a half-written spare file is ignored', () => {
  writeFileSync(join(folder, '0001.json.part'), '{');
  expect(openStore(folder, FIRST).latest().number).toBe(0);
});

test('taking out the calm corner is kept, listed by name, and can be put back', () => {
  const store = openStore(folder, FIRST);
  const first = store.latest().content;
  store.save({ ...first, hideCalmCorner: true }, 0);
  expect(store.latest().content.hideCalmCorner).toBe(true);
  store.save(first, 1);
  expect(store.latest().content).toEqual(first);
  expect(store.list().map(({ changed }) => changed)).toEqual([['Calm corner'], ['Calm corner'], []]);
});
