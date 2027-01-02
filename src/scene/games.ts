import { isSettled, OFF, run } from '../play/bubbles.ts';
import type { Tube, Wanted } from '../play/bubbles.ts';
import { SPOTS, placeAt, secondsOf, throwFrom } from '../play/throw.ts';
import type { Journey, Result, Throw } from '../play/throw.ts';
import type { Position } from '../rooms.ts';

// How the games in the rooms run. The 3D view and the still pictures both use this, so they play the same.

const SHOW_WAY_MS = 2500; // how long a throw shows as a still picture, for people who want less movement
const LONGEST_STEP = 0.1; // seconds. After a pause, carry on rather than jump ahead

export type ThrowEvents = { arrived: (result: Result) => void; stopped: (result: Result, spot: number) => void };

type Ball = {
  show: (at: Position) => void;
  /** Shows the whole way through the air at once, or hides it. */
  showWay: (journey: Journey | undefined) => void;
  draw: () => void;
  wantsLessMovement: () => boolean;
};

/** The basketball: where it waits, and the throw it is in the middle of. */
export function createThrower({ show, showWay, draw, wantsLessMovement }: Ball) {
  let spot = 0;
  let thrown = 0; // goes up with every throw, and when one is cut short
  let flying = false;

  /** Puts the ball down at one of its places, cutting short any throw. */
  const put = (at: number) => {
    thrown++;
    flying = false;
    spot = at;
    showWay(undefined);
    show(SPOTS[at]!);
  };

  return {
    put,
    spot: () => spot,
    /** `arrived` is called at the hoop, and `stopped` once the ball is still again, with the place it stopped at. */
    throwBall(size: Throw, on: ThrowEvents) {
      if (flying) return;
      const journey = throwFrom(spot, size);
      const mine = ++thrown;
      flying = true;
      const finish = () => {
        put(journey.next);
        draw();
        on.stopped(journey.result, spot);
      };

      if (wantsLessMovement()) {
        showWay(journey);
        draw();
        on.arrived(journey.result);
        setTimeout(() => mine === thrown && finish(), SHOW_WAY_MS);
        return;
      }
      let [time, last, arrived]: [number, number | undefined, boolean] = [0, undefined, false];
      const step = (now: number) => {
        if (mine !== thrown) return; // somebody left
        time += Math.min((now - (last ?? now)) / 1000, LONGEST_STEP);
        last = now;
        if (time >= secondsOf(journey)) return finish();
        show(placeAt(journey, time));
        draw();
        if (!arrived && time >= journey.legs[0]!.seconds) {
          arrived = true;
          on.arrived(journey.result);
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
  };
}

type Bubbles = {
  show: (now: Tube) => void;
  draw: () => void;
  isSeen: () => boolean;
  wantsLessMovement: () => boolean;
};

/** The bubble tube. It draws until it has nothing more to do, or until nobody can see it. */
export function createBubbling({ show, draw, isSeen, wantsLessMovement }: Bubbles) {
  let now = OFF;
  let wanted: Wanted = { on: false, colour: 0 };
  let running = false;
  show(now);

  const keepGoing = () => {
    if (running) return;
    running = true;
    let last: number | undefined;
    const step = (time: number) => {
      if (!isSeen()) {
        running = false;
        wanted = { on: false, colour: 0 };
        now = { ...OFF, risen: now.risen };
        return show(now);
      }
      const still = wantsLessMovement();
      const next = run(now, wanted, Math.min((time - (last ?? time)) / 1000, LONGEST_STEP));
      now = still ? { ...next, risen: now.risen } : next; // the colour still changes, but the bubbles stay where they are
      last = time;
      show(now);
      draw();
      running = !isSettled(now, wanted, still);
      if (running) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  return {
    ask(next: Wanted) {
      wanted = next;
      keepGoing();
    },
    /** Slows down and stops by itself. */
    stop() {
      wanted = { on: false, colour: 0 };
    },
  };
}
