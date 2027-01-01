import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// The first page shows one of these before anything else, so they must be quick on a slow phone.
test.each(['classroom.jpg', 'classroom-wide.jpg'])('%s is on the first page, and is small', (name) => {
  expect(readFileSync('index.html', 'utf8')).toContain(`/pictures/${name}`);
  expect(readFileSync(`public/pictures/${name}`).length).toBeLessThan(150_000);
});
