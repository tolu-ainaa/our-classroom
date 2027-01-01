import { CRAYONS } from '../content/colouring.ts';
import type { CrayonId } from '../content/colouring.ts';
import { PAPER, STAMP_SIZE, onPaper } from '../content/my-picture.ts';
import type { Mark } from '../content/my-picture.ts';
import { STAMPS } from '../content/stamps.ts';

const SHARPNESS = 2; // dots for each unit of paper, so it stays clear on a phone and on the 3D board
const CRAYON_WIDTH = 14;

const wax = new Map<CrayonId, CanvasPattern>();

/** A crayon's colour with a few pale streaks, like the coloured shapes in the colouring pop-up. */
function waxOf(id: CrayonId, paper: CanvasRenderingContext2D): CanvasPattern {
  let pattern = wax.get(id);
  if (!pattern) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 24;
    const brush = tile.getContext('2d')!;
    brush.fillStyle = CRAYONS.find((crayon) => crayon.id === id)!.colour;
    brush.fillRect(0, 0, 24, 24);
    brush.strokeStyle = 'rgb(255 255 255 / 0.4)';
    brush.stroke(new Path2D('M3 24L12 0M14 20L19 7M22 24L24 19M0 8L3 0'));
    pattern = paper.createPattern(tile, 'repeat')!;
    wax.set(id, pattern);
  }
  return pattern;
}

/** Gets a canvas ready to be paper. Returns nothing on a device that can't draw. */
export function makePaper(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  canvas.width = PAPER.width * SHARPNESS;
  canvas.height = PAPER.height * SHARPNESS;
  const paper = canvas.getContext('2d');
  paper?.scale(SHARPNESS, SHARPNESS);
  return paper;
}

/** Draws a crayon line. `points` is x, y, x, y… and a single point makes a dot. */
export function paintLine(paper: CanvasRenderingContext2D, crayon: CrayonId, points: readonly number[]) {
  const [x = 0, y = 0] = points;
  paper.beginPath();
  paper.moveTo(x, y);
  paper.lineTo(x + 0.1, y); // so that a dot shows
  for (let i = 2; i < points.length; i += 2) paper.lineTo(points[i]!, points[i + 1]!);
  paper.strokeStyle = waxOf(crayon, paper);
  paper.lineWidth = CRAYON_WIDTH;
  paper.lineCap = paper.lineJoin = 'round';
  paper.stroke();
}

/** Draws everything on the paper, from the beginning. */
export function paint(paper: CanvasRenderingContext2D, marks: readonly Mark[]) {
  paper.fillStyle = '#fff';
  paper.fillRect(0, 0, PAPER.width, PAPER.height);
  for (const mark of onPaper(marks)) {
    if (mark.kind === 'line') paintLine(paper, mark.crayon, mark.points);
    if (mark.kind !== 'stamp') continue;
    paper.save();
    paper.translate(mark.x - STAMP_SIZE / 2, mark.y - STAMP_SIZE / 2);
    paper.scale(STAMP_SIZE / 100, STAMP_SIZE / 100);
    paper.strokeStyle = '#2b2745';
    paper.lineWidth = 4;
    paper.lineJoin = 'round';
    for (const { path, colour } of STAMPS.find(({ id }) => id === mark.stamp)!.parts) {
      const shape = new Path2D(path);
      paper.fillStyle = colour;
      paper.fill(shape);
      paper.stroke(shape);
    }
    paper.restore();
  }
}
