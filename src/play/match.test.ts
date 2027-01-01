import { expect, test } from 'vitest';
import { createRounds } from './match.ts';

const CARDS = ['coat', 'table', 'toilet', 'sensory-room', 'bubble-tube'].map((symbol) => ({ symbol }));
const play = (cards: typeof CARDS, rounds: number) => {
  const next = createRounds(cards);
  return Array.from({ length: rounds }, next);
};

test('every question has three different cards, and the right one is there once', () => {
  for (const { find, cards } of play(CARDS, 500)) {
    expect(new Set(cards.map(({ symbol }) => symbol)).size).toBe(3);
    expect(cards.filter((card) => card === find)).toHaveLength(1);
  }
});

test('asks for every card before asking again, and never the same one twice running', () => {
  const asked = play(CARDS, 500).map(({ find }) => find.symbol);
  for (let i = 0; i < asked.length; i += 5) expect(new Set(asked.slice(i, i + 5)).size).toBe(5);
  for (let i = 1; i < asked.length; i++) expect(asked[i]).not.toBe(asked[i - 1]);
});

test('the right card can be anywhere on the board', () => {
  const places = play(CARDS, 300).map(({ find, cards }) => cards.indexOf(find));
  expect(new Set(places)).toEqual(new Set([0, 1, 2]));
});

test('two places with the same symbol are never on the board together', () => {
  const twins = [...CARDS, { symbol: 'table' }];
  for (const { cards } of play(twins, 500)) expect(new Set(cards.map(({ symbol }) => symbol)).size).toBe(3);
});
