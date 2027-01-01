import { PAPER } from '../content/my-picture.ts';

export type Spot = { x: number; y: number };

/** The way each arrow key moves the crayon. */
export const ARROWS: Record<string, Spot> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

/** Moves the crayon the way the held arrow keys point. Two keys go diagonally, and it never leaves the paper. */
export function movePen({ x, y }: Spot, held: Iterable<string>, distance: number): Spot {
  let [across, down] = [0, 0];
  for (const key of held) {
    across += ARROWS[key]?.x ?? 0;
    down += ARROWS[key]?.y ?? 0;
  }
  const far = Math.hypot(across, down) || 1; // so going diagonally is no faster
  const onto = (part: number, size: number) => Math.min(Math.max(part, 0), size);
  return { x: onto(x + (across / far) * distance, PAPER.width), y: onto(y + (down / far) * distance, PAPER.height) };
}
