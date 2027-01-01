import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { DRAWINGS } from './drawings.ts';

const files = readdirSync('public/drawings');

test('every drawing has a picture, and every picture is in the list', () => {
  expect(files.sort()).toEqual(DRAWINGS.map(({ id }) => `${id}.svg`).sort());
});

test.each(files)('%s is small, and loads nothing from anywhere else', (name) => {
  const svg = readFileSync(`public/drawings/${name}`, 'utf8');
  expect(svg.length).toBeLessThan(15_000);
  expect(svg.replace('http://www.w3.org/2000/svg', '')).not.toMatch(/https?:|<script|<image/);
});
