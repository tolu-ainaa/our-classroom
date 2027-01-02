import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Some school iPads stop at iPadOS 15. Vite rewrites newer code for them, but it can't do that for these.
const TOO_NEW = /color-mix\(|[\d.]lh\b|@container|@starting-style|animation-timeline|text-wrap|\.toSorted\(|\.toReversed\(|\.findLast\(|Object\.groupBy/;

test.each(globSync(['index.html', 'src/**/*.{ts,css}'], { exclude: ['src/teacher/**', '**/*.test.ts'] }))('%s only uses what an iPad with iPadOS 15 has', (file) => {
  expect(readFileSync(file, 'utf8')).not.toMatch(TOO_NEW);
});
