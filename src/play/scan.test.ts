import { expect, test } from 'vitest';
import { ROUNDS, createScanner } from './scan.ts';

function setUp(all: string[], groups: Record<string, string[]> = {}) {
  const picked: string[] = [];
  const page = { all, groups, lit: undefined as string | undefined };
  const scanner = createScanner<string>({
    choices: (group) => (group === undefined ? page.all : page.groups[group]!),
    isGroup: (choice) => choice in page.groups,
    first: (choices) => choices[0],
    light: (choice) => (page.lit = choice),
    pick: (choice) => {
      picked.push(choice);
      return choice.startsWith('crayon');
    },
  });
  const tick = (times = 1) => {
    for (let i = 0; i < times; i++) scanner.tick();
    return page.lit;
  };
  return { page, picked, scanner, tick };
}

test('lights up each choice in turn, then starts again', () => {
  const { page, scanner, tick } = setUp(['a', 'b', 'c']);
  scanner.start();
  expect(page.lit).toBe('a');
  expect([tick(), tick(), tick()]).toEqual(['b', 'c', 'a']);
});

test('a press picks the choice that is lit, and stays there so it can be picked again', () => {
  const { page, picked, scanner, tick } = setUp(['a', 'b', 'c']);
  scanner.start();
  tick();
  scanner.press();
  scanner.press();
  expect(picked).toEqual(['b', 'b']);
  expect(page.lit).toBe('b');
});

test('rests after a few rounds with no press, and the next press only wakes it', () => {
  const { page, picked, scanner, tick } = setUp(['a', 'b']);
  scanner.start();
  expect(tick(2 * ROUNDS - 1)).toBe('b');
  expect(tick()).toBeUndefined();
  expect(tick(5)).toBeUndefined();
  scanner.press();
  expect(page.lit).toBe('a');
  expect(picked).toEqual([]);
});

test('a press starts the rounds again', () => {
  const { scanner, tick } = setUp(['a', 'b']);
  scanner.start();
  tick(2 * ROUNDS - 1);
  scanner.press();
  expect(tick(2 * ROUNDS - 1)).toBe('a');
});

test('a group is one choice until it is picked, and picking a crayon goes on to what comes next', () => {
  const { page, picked, scanner, tick } = setUp(['box', 'paper', 'back'], { box: ['crayon 1', 'crayon 2'] });
  scanner.start();
  scanner.press();
  expect(picked).toEqual([]);
  expect(page.lit).toBe('crayon 1');
  tick();
  scanner.press();
  expect(picked).toEqual(['crayon 2']);
  expect(page.lit).toBe('paper');
});

test('a picture stays open for more, and closes after one round with no press', () => {
  const { page, scanner, tick } = setUp(['picture', 'back'], { picture: ['sun', 'sea', 'sand'] });
  scanner.start();
  scanner.press();
  tick();
  scanner.press();
  expect(page.lit).toBe('sea');
  expect([tick(), tick(), tick()]).toEqual(['sand', 'sun', 'back']);
});

test('carries on when the lit choice goes away', () => {
  const { page, scanner, tick } = setUp(['a', 'b', 'c']);
  scanner.start();
  tick();
  page.all = ['a', 'c'];
  expect(tick()).toBe('a');
  page.all = [];
  expect(tick()).toBeUndefined();
});

test('does nothing with an empty page or an empty group', () => {
  const empty = setUp([]);
  empty.scanner.press();
  expect(empty.tick()).toBeUndefined();
  const { page, scanner } = setUp(['box', 'back'], { box: [] });
  scanner.start();
  scanner.press();
  expect(page.lit).toBe('box');
});
