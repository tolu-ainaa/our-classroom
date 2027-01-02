import { BUBBLES, WATER, bubbleAt } from '../play/bubbles.ts';
import type { Light, Tube, Wanted } from '../play/bubbles.ts';
import { BALL_SIZE, SPOTS, placeAt } from '../play/throw.ts';
import type { Journey, Throw } from '../play/throw.ts';
import type { Position, RoomId } from '../rooms.ts';
import { createBubbling, createThrower } from './games.ts';
import type { ThrowEvents } from './games.ts';
import type { RoomViewOptions, View } from './room-view.ts';
import { frameIn, pointIn, stillFor, stillUrl } from './stills.ts';
import type { Frame, Still } from './stills.ts';

const FADE_MS = 400; // matches .stage canvas in stage.css
const GHOSTS = 7; // as many as in ball.ts
const PINNED = { middle: [-1.15, 1.5, 3.4] as Position, width: 1.2, height: 0.9 }; // the picture on the whiteboard

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

async function loadPicture(url: string): Promise<HTMLImageElement> {
  const picture = new Image();
  picture.src = url;
  await picture.decode();
  return picture;
}

/**
 * Does the same job as room-view.ts on a device that can't show 3D. Every view is a still picture, and the
 * bubbles, the basketball and a pupil's own drawing are drawn on top. Only walking around needs real 3D.
 */
export function createFlatView(canvas: HTMLCanvasElement, { wantsLessMovement, onStill, hideCalmCorner }: RoomViewOptions) {
  const pen = canvas.getContext('2d')!;
  let request = 0;
  let current: { room: RoomId; spot: Exclude<View, 'walk'> } | undefined;
  let shown: { still: Still; picture: HTMLImageElement } | undefined;
  let asleep = true;
  let pinned: HTMLCanvasElement | undefined;
  let balls: readonly { at: Position; faded: boolean }[] = [];
  let tube: Tube;

  const size = () => ({ width: canvas.clientWidth, height: canvas.clientHeight });
  const bestStill = () => stillFor(current!.room, current!.spot, size().width / size().height);

  /** Where a point in the room is in the window, and how big a metre is there. */
  const placeOf = (still: Still, frame: Frame, point: Position) => {
    const { across, down, metre } = pointIn(still, point);
    return { x: frame.left + across * frame.width, y: frame.top + down * frame.height, metre: metre * frame.height };
  };

  const draw = () => {
    if (!shown || !current) return;
    const { still, picture } = shown;
    const { width, height } = size();
    if (!width || !height) return; // hidden
    const dots = Math.min(window.devicePixelRatio, 2);
    const [across, down] = [Math.round(width * dots), Math.round(height * dots)];
    if (canvas.width !== across || canvas.height !== down) Object.assign(canvas, { width: across, height: down });
    pen.setTransform(dots, 0, 0, dots, 0, 0);
    pen.clearRect(0, 0, width, height);
    const frame = frameIn(still, width, height);
    pen.drawImage(picture, frame.left, frame.top, frame.width, frame.height);

    const put = (point: Position) => placeOf(still, frame, point);
    if (current.spot === 'board' && pinned) drawPinned(pen, pinned, put(PINNED.middle));
    if (current.spot === 'bubble-tube') drawTube(pen, tube, put);
    if (current.spot === 'basketball') for (const ball of balls) drawBall(pen, ball, put);
    onStill(asleep ? undefined : { ...current, atDoor: false });
  };

  const thrower = createThrower({
    show: (at) => (balls = [{ at, faded: false }]),
    showWay(journey: Journey | undefined) {
      if (!journey) return;
      const flight = journey.legs[0]!.seconds;
      const way = Array.from({ length: GHOSTS }, (_, i) => ({ at: placeAt(journey, ((i + 1) / GHOSTS) * flight), faded: true }));
      balls = [...balls, ...way];
    },
    draw,
    wantsLessMovement,
  });
  thrower.put(0);

  const bubbling = createBubbling({
    show: (now) => (tube = now),
    draw,
    isSeen: () => current?.spot === 'bubble-tube' && !asleep,
    wantsLessMovement,
  });

  const loadBest = async () => {
    const still = bestStill();
    return { still, picture: await loadPicture(stillUrl(still, hideCalmCorner)) };
  };

  new ResizeObserver(async () => {
    draw();
    const { width } = size();
    if (asleep || !shown || !width || shown.still.name === bestStill().name) return;
    const mine = request;
    const next = await loadBest().catch(() => undefined); // the other picture still does
    if (!next || mine !== request) return;
    shown = next;
    draw();
  }).observe(canvas);

  return {
    /** Fades from one picture to the next. */
    async go(room: RoomId, to: View): Promise<void> {
      if (to === 'walk') return; // walk.ts goes to the "Look around" page instead
      const mine = ++request;
      const fading = asleep ? undefined : wait(FADE_MS);
      canvas.classList.remove('shown');
      onStill(undefined);
      await fading;
      if (mine !== request) return;
      current = { room, spot: to };
      if (to !== 'basketball') thrower.put(0); // the game starts again at each visit
      const next = await loadBest();
      if (mine !== request) return;
      shown = next;
      asleep = false;
      draw();
      canvas.classList.add('shown');
      await wait(FADE_MS);
    },
    steer() {},
    look() {},
    runTube(wanted: Wanted) {
      if (current?.spot === 'bubble-tube' && !asleep) bubbling.ask(wanted);
    },
    ballSpot: thrower.spot,
    throwBall(size: Throw, on: ThrowEvents) {
      if (current?.spot === 'basketball' && !asleep) thrower.throwBall(size, on);
    },
    sleep() {
      request++;
      asleep = true;
      thrower.put(0);
      canvas.classList.remove('shown');
    },
    pin(picture: HTMLCanvasElement | undefined) {
      pinned = picture;
      draw();
    },
    find(position: Position): { across: number; down: number } {
      const { width, height } = size();
      const { x, y } = placeOf(shown!.still, frameIn(shown!.still, width, height), position);
      return { across: x / width, down: y / height };
    },
  };
}

type Put = (point: Position) => { x: number; y: number; metre: number };

/** A sheet of paper with a magnet at each side. */
function drawPinned(pen: CanvasRenderingContext2D, picture: HTMLCanvasElement, { x, y, metre }: ReturnType<Put>) {
  const [width, height] = [PINNED.width * metre, PINNED.height * metre];
  const [left, top] = [x - width / 2, y - height / 2];
  pen.fillStyle = '#c9b8a0';
  pen.fillRect(left - 0.015 * metre, top - 0.015 * metre, width + 0.03 * metre, height + 0.03 * metre);
  pen.drawImage(picture, left, top, width, height);
  for (const [side, colour] of [[0.1, '#e5484d'], [1.1, '#3b7fdb']] as const) {
    circle(pen, left + side * metre, top + 0.02 * metre, 0.035 * metre, colour);
  }
}

/** Coloured water with bubbles in it. */
function drawTube(pen: CanvasRenderingContext2D, { power, risen, light }: Tube, put: Put) {
  const [x, y, z] = WATER.foot;
  const colour = (strength: number) => `rgb(${light.map(onScreen).join(' ')} / ${strength})`;
  const foot = put([x, y, z]);
  const top = put([x, y + WATER.height, z]);

  const middle = put([x, y + WATER.height / 2, z]);
  const glow = pen.createRadialGradient(middle.x, middle.y, 0, middle.x, middle.y, middle.metre * 1.1);
  glow.addColorStop(0, colour(power * 0.35));
  glow.addColorStop(1, colour(0));
  pen.fillStyle = glow;
  pen.fillRect(middle.x - middle.metre * 1.1, middle.y - middle.metre * 1.1, middle.metre * 2.2, middle.metre * 2.2);

  pen.fillStyle = colour(power * 0.65);
  pen.beginPath();
  for (const [end, side] of [[foot, -1], [foot, 1], [top, 1], [top, -1]] as const) pen.lineTo(end.x + side * WATER.radius * end.metre, end.y);
  pen.fill();

  for (let i = 0; i < BUBBLES; i++) {
    const { at, size } = bubbleAt(i, risen);
    const bubble = put(at);
    circle(pen, bubble.x, bubble.y, size * bubble.metre, 'rgb(255 255 255 / 0.8)');
  }
}

/** The 3D view gives light as amounts. Screens use numbers up to 255, which go up faster at the dark end. */
const onScreen = (amount: Light[number]) => Math.round(255 * amount ** (1 / 2.2));

/** An orange ball with its lines, and a soft shadow under it. */
function drawBall(pen: CanvasRenderingContext2D, { at, faded }: { at: Position; faded: boolean }, put: Put) {
  const { x, y, metre } = put(at);
  const size = BALL_SIZE * metre;
  if (!faded) {
    const floor = put([at[0], 0.026, at[2]]);
    const away = 1 + at[1] - SPOTS[0]![1]; // wider and fainter as the ball goes up
    pen.fillStyle = `rgb(0 0 0 / ${0.25 / away})`;
    pen.beginPath();
    pen.ellipse(floor.x, floor.y, BALL_SIZE * floor.metre * away, BALL_SIZE * floor.metre * away * 0.35, 0, 0, Math.PI * 2);
    pen.fill();
  }
  pen.save();
  if (faded) pen.globalAlpha = 0.45;
  circle(pen, x, y, size, '#e8883c');
  pen.clip();
  pen.strokeStyle = '#5b3317';
  pen.lineWidth = size * 0.08;
  pen.translate(x, y);
  pen.rotate(at[0] * 6); // it turns as it travels
  pen.beginPath();
  pen.moveTo(-size, 0);
  pen.lineTo(size, 0);
  pen.moveTo(0, -size);
  pen.lineTo(0, size);
  for (const side of [-1, 1]) {
    pen.moveTo(side * size * 1.45 + size * 0.95, 0);
    pen.arc(side * size * 1.45, 0, size * 0.95, 0, Math.PI * 2);
  }
  pen.stroke();
  pen.restore();
}

function circle(pen: CanvasRenderingContext2D, x: number, y: number, size: number, colour: string) {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.arc(x, y, size, 0, Math.PI * 2);
  pen.fill();
}
