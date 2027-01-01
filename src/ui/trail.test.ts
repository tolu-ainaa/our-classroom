import { expect, test } from 'vitest';
import { step } from './trail.ts';

const walk = (...pages: string[]) => {
  let result = step([], pages[0]!);
  for (const page of pages.slice(1)) result = step(result.trail, page);
  return result;
};

test('a shared link has nowhere to go back to', () => {
  expect(walk('toilet')).toEqual({ trail: ['toilet'], move: 'start', left: undefined });
});

test('board, room, place, and back again one page at a time', () => {
  expect(walk('board', 'look', 'pegs').trail).toEqual(['board', 'look', 'pegs']);
  expect(walk('board', 'look', 'pegs', 'look')).toEqual({ trail: ['board', 'look'], move: 'back', left: 'pegs' });
  expect(walk('board', 'look', 'pegs', 'look', 'board')).toEqual({ trail: ['board'], move: 'back', left: 'look' });
});

test('changing rooms stays on the same page', () => {
  expect(walk('board', 'look', 'look')).toEqual({ trail: ['board', 'look'], move: 'stay', left: 'look' });
});

test('walking goes back to the whole room, even from a shared link', () => {
  expect(walk('board', 'look', 'walk', 'look')).toEqual({ trail: ['board', 'look'], move: 'back', left: 'walk' });
  expect(walk('walk', 'look')).toEqual({ trail: ['look'], move: 'back', left: 'walk' });
});

test('closing a pop-up goes back to its corner, even from a shared link', () => {
  expect(walk('board', 'look', 'art', 'drawings', 'art')).toEqual({ trail: ['board', 'look', 'art'], move: 'back', left: 'drawings' });
  expect(walk('bounce', 'sports')).toEqual({ trail: ['sports'], move: 'back', left: 'bounce' });
  expect(walk('basketball', 'sports')).toEqual({ trail: ['sports'], move: 'back', left: 'basketball' });
  expect(walk('drawings', 'art')).toEqual({ trail: ['art'], move: 'back', left: 'drawings' });
});

test("closing a place's photo or video goes back to the place", () => {
  expect(walk('board', 'pegs', 'pegs-photo', 'pegs')).toEqual({ trail: ['board', 'pegs'], move: 'back', left: 'pegs-photo' });
  expect(walk('sensory-room-video', 'sensory-room')).toEqual({ trail: ['sensory-room'], move: 'back', left: 'sensory-room-video' });
  expect(walk('sensory-room-video', 'calm', 'sensory-room-video').move).toBe('back');
});

test('the matching game can lead to a place and back', () => {
  expect(walk('look', 'match', 'pegs', 'match')).toEqual({ trail: ['look', 'match'], move: 'back', left: 'pegs' });
  expect(walk('match', 'look')).toEqual({ trail: ['look'], move: 'back', left: 'match' });
});

test('the picture on the board leads back to the paper', () => {
  expect(walk('art', 'draw', 'my-picture', 'draw')).toEqual({ trail: ['art', 'draw'], move: 'back', left: 'my-picture' });
  expect(walk('my-picture', 'draw')).toEqual({ trail: ['draw'], move: 'back', left: 'my-picture' });
});

test('the calm corner goes back to wherever somebody was', () => {
  for (const pages of [['board'], ['board', 'pegs'], ['board', 'look', 'walk'], ['walk'], ['toilet']]) {
    const last = pages.at(-1)!;
    expect(walk(...pages, 'calm')).toEqual({ trail: [...pages, 'calm'], move: 'on', left: last });
    expect(walk(...pages, 'calm', last)).toEqual({ trail: pages, move: 'back', left: 'calm' });
  }
});

test('the board always starts again, however somebody got there', () => {
  expect(walk('toilet', 'board')).toEqual({ trail: ['board'], move: 'back', left: 'toilet' });
});
