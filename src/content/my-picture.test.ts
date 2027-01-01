import { expect, test } from 'vitest';
import { PAPER, STAMP_SIZE, describe, nextSpot, onPaper, readMarks } from './my-picture.ts';
import type { Mark } from './my-picture.ts';
import { STAMPS } from './stamps.ts';

const line: Mark = { kind: 'line', crayon: 'red', points: [1, 2, 3, 4] };
const star: Mark = { kind: 'stamp', stamp: 'star', x: 50, y: 60 };
const clear: Mark = { kind: 'clear' };

test('a clean sheet hides what came before, and undoing it brings everything back', () => {
  const marks = [line, star, clear];
  expect(onPaper(marks)).toEqual([]);
  expect(onPaper([...marks, star])).toEqual([star]);
  expect(onPaper(marks.slice(0, -1))).toEqual([line, star]);
});

test('each new stamp lands in an empty part of the paper, and all of it stays on', () => {
  const marks: Mark[] = [];
  for (let i = 0; i < 9; i++) marks.push({ kind: 'stamp', stamp: 'star', ...nextSpot(marks) });
  const spots = marks.flatMap((mark) => (mark.kind === 'stamp' ? [mark] : []));
  expect(new Set(spots.map(({ x, y }) => `${x},${y}`)).size).toBe(9);
  for (const { x, y } of spots) {
    expect(Math.min(x, PAPER.width - x, y, PAPER.height - y)).toBeGreaterThanOrEqual(STAMP_SIZE / 2);
  }
  for (let i = 0; i < 40; i++) marks.push({ kind: 'stamp', stamp: 'star', ...nextSpot(marks) }); // never runs out
});

test('a saved picture comes back the same', () => {
  const marks = [line, clear, star];
  expect(readMarks(JSON.parse(JSON.stringify(marks)))).toEqual(marks);
});

test('damaged parts of a saved picture are left out', () => {
  const bad = [null, 3, {}, { ...line, crayon: 'gold' }, { ...line, points: [1, 2, 3] }, { ...line, points: [1, 'x'] }, { ...star, stamp: 'dog' }, { ...star, x: null }];
  expect(readMarks([...bad, star])).toEqual([star]);
  for (const saved of [undefined, null, 'hello', {}]) expect(readMarks(saved)).toEqual([]);
});

test('the picture can be read out', () => {
  expect(describe([])).toBe('empty paper');
  expect(describe([line, star])).toBe('1 crayon line, star');
});

test('every stamp has its own name', () => {
  expect(new Set(STAMPS.map(({ name }) => name)).size).toBe(STAMPS.length);
});
