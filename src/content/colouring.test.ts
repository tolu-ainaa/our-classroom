import { expect, test } from 'vitest';
import { CRAYONS, PICTURES } from './colouring.ts';

const unique = (items: readonly string[]) => expect(new Set(items).size).toBe(items.length);

test('every picture, shape and crayon has its own name', () => {
  unique(CRAYONS.map(({ name }) => name));
  unique(CRAYONS.map(({ colour }) => colour));
  unique(PICTURES.map(({ id }) => id));
  for (const { shapes } of PICTURES) {
    unique(shapes.map(({ id }) => id));
    unique(shapes.map(({ name }) => name));
  }
});
