import { readdirSync, readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { HOOP } from '../play/throw.ts';
import { shotOf } from './framing.ts';
import { SHOWS_CALM, STILL_VIEWS, frameIn, pointIn, stillFor, stillUrl, stillsOf } from './stills.ts';
import type { StillShot } from './stills.ts';
import shots from './stills.json' with { type: 'json' };

const all = STILL_VIEWS.flatMap(([room, spot]) => stillsOf(room, spot).map((still) => ({ room, spot, still })));

test.each(all)('the picture $still.name was taken from where the 3D camera stands now', ({ room, spot, still }) => {
  // If this fails, a view has moved: take the pictures again with tools/still-pictures.html.
  const { from, to, angle } = shotOf(room, spot, still.least);
  const saved = (shots as unknown as Record<string, StillShot>)[still.name]!;
  expect(from.distanceTo(new Vector3(...saved.from))).toBeLessThan(0.001);
  expect(to.distanceTo(new Vector3(...saved.to))).toBeLessThan(0.001);
  expect(saved.angle).toBe(angle);
});

test('every picture is there, and small', () => {
  for (const { still } of all) expect(readFileSync(`public${stillUrl(still)}`).length).toBeLessThan(50_000);
  expect(readdirSync('public/pictures/stills')).toHaveLength(all.length);
});

test('a classroom with no calm corner has pictures of its own, and only where they are different', () => {
  const others = all.map(({ still }) => stillUrl(still, true)).filter((url) => url.includes('/no-calm/'));
  expect(others).toHaveLength(SHOWS_CALM.length);
  for (const url of others) expect(readFileSync(`public${url}`).length).toBeLessThan(50_000);
  expect(readdirSync('public/pictures/no-calm')).toHaveLength(SHOWS_CALM.length + 2); // and two for the first page
});

test('a point is in the same place in a picture as three.js says', () => {
  const still = stillFor('classroom', 'basketball', 1.5);
  const { from, to, angle } = shotOf('classroom', 'basketball', still.least);
  const camera = new PerspectiveCamera(angle, still.most, 0.1, 60);
  camera.position.copy(from);
  camera.lookAt(to);
  camera.updateMatrixWorld();
  const { x, y } = new Vector3(...HOOP).project(camera);
  const point = pointIn(still, HOOP);
  expect(point.across).toBeCloseTo((x + 1) / 2, 3);
  expect(point.down).toBeCloseTo((1 - y) / 2, 3);
});

test('a picture fills its window, and never loses what matters', () => {
  const still = stillFor('classroom', 'pegs', 1.5);
  for (const width of [110, 150, 180, 250]) {
    const frame = frameIn(still, width, 100);
    expect(frame.left).toBeLessThanOrEqual(0);
    expect(frame.top).toBeLessThanOrEqual(0);
  }
  const narrow = frameIn(stillFor('classroom', 'pegs', 0.5), 50, 100);
  expect(narrow.height * 0.6).toBeCloseTo(50); // the part that matters is exactly as wide as the window
  expect(frameIn(stillFor('classroom', 'whole', 3), 300, 100).height).toBe(100); // a whole room isn't cut off
});
