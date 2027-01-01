import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SYMBOLS } from './symbols.ts';

const files = readdirSync('public/symbols').filter((name) => name.endsWith('.png'));

test('every symbol has a picture, and every picture is in the list', () => {
  expect(files.sort()).toEqual(Object.keys(SYMBOLS).map((id) => `${id}.png`).sort());
});

test.each(files)('%s is a 500 by 500 PNG', (name) => {
  const file = readFileSync(`public/symbols/${name}`);
  expect(file.toString('latin1', 1, 4)).toBe('PNG');
  expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([500, 500]);
});

test('no picture is listed twice', () => {
  const numbers = Object.values(SYMBOLS).map(({ arasaac }) => arasaac);
  expect(new Set(numbers).size).toBe(numbers.length);
});
