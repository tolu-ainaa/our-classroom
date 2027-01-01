import { CRAYONS } from './colouring.ts';
import type { CrayonId } from './colouring.ts';
import { STAMPS } from './stamps.ts';
import type { StampId } from './stamps.ts';

/** The paper's size. Every mark is measured on it, so a picture looks the same on any screen. */
export const PAPER = { width: 400, height: 300 } as const;
export const STAMP_SIZE = 90;

/** One thing somebody did. Undo takes the last one away, even a clean sheet. */
export type Mark =
  | { kind: 'line'; crayon: CrayonId; points: number[] } // x, y, x, y…
  | { kind: 'stamp'; stamp: StampId; x: number; y: number }
  | { kind: 'clear' };

/** What is on the paper now: everything since the last clean sheet. */
export function onPaper(marks: readonly Mark[]): Mark[] {
  return marks.slice(marks.map(({ kind }) => kind).lastIndexOf('clear') + 1);
}

/** Where stamps land, spread out so that a few of them already look like a picture. */
const SPOTS: readonly (readonly [x: number, y: number])[] = [
  [200, 150], [75, 75], [325, 75], [75, 225], [325, 225], [200, 55], [200, 245], [75, 150], [325, 150], [137, 110], [263, 110], [137, 200], [263, 200],
];

/** The emptiest spot for the next stamp. Stamps never run out of room: they start to overlap instead. */
export function nextSpot(marks: readonly Mark[]): { x: number; y: number } {
  const stamps = onPaper(marks).filter((mark) => mark.kind === 'stamp');
  const near = (x: number, y: number) => stamps.filter((stamp) => Math.hypot(stamp.x - x, stamp.y - y) < 60).length;
  const [x, y] = SPOTS.reduce((best, spot) => (near(...spot) < near(...best) ? spot : best));
  return { x, y };
}

/** The picture in words, for people who can't see it. */
export function describe(marks: readonly Mark[]): string {
  const now = onPaper(marks);
  const lines = now.filter(({ kind }) => kind === 'line').length;
  const stamps = now.flatMap((mark) => (mark.kind === 'stamp' ? [nameOf(mark.stamp).toLowerCase()] : []));
  const parts = [...(lines ? [lines === 1 ? '1 crayon line' : `${lines} crayon lines`] : []), ...stamps];
  return parts.length ? parts.join(', ') : 'empty paper';
}

export const nameOf = (id: StampId) => STAMPS.find((stamp) => stamp.id === id)!.name;

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** Reads saved marks. Anything damaged is left out, so a bad save can never stop the page. */
export function readMarks(saved: unknown): Mark[] {
  if (!Array.isArray(saved)) return [];
  return saved.flatMap((mark): Mark[] => {
    const { kind, crayon, points, stamp, x, y } = (mark ?? {}) as Record<string, unknown>;
    if (kind === 'clear') return [{ kind }];
    if (kind === 'line') {
      const known = CRAYONS.find(({ id }) => id === crayon);
      const good = Array.isArray(points) && points.length >= 2 && points.length % 2 === 0 && points.every(isNumber);
      return known && good ? [{ kind, crayon: known.id, points }] : [];
    }
    if (kind === 'stamp') {
      const known = STAMPS.find(({ id }) => id === stamp);
      return known && isNumber(x) && isNumber(y) ? [{ kind, stamp: known.id, x, y }] : [];
    }
    return [];
  });
}
