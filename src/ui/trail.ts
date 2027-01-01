type Step = {
  /** The pages open now, from the first to the newest. */
  trail: readonly string[];
  move: 'start' | 'on' | 'back' | 'stay';
  /** The page somebody just left. */
  left: string | undefined;
};

/** Pages that always lead back to one other page, even when they were opened from a shared link. */
const PARENTS: Record<string, string> = { walk: 'look', drawings: 'art', colouring: 'art', draw: 'art', 'my-picture': 'draw', playing: 'sports', bounce: 'sports', basketball: 'sports', match: 'look', settings: 'board' };

/** The page a pop-up or a game belongs to. A place's photo or video belongs to the place: pegs-photo to pegs. */
const parentOf = (page: string) => PARENTS[page] ?? /^(.+)-(photo|video)$/.exec(page)?.[1];

/** Works out whether a new address means going on to a page, back to the last one, or staying. */
export function step(trail: readonly string[], page: string): Step {
  const left = trail.at(-1);
  if (left === undefined) return { trail: [page], move: 'start', left };
  if (left === page) return { trail, move: 'stay', left };
  if (page === 'board') return { trail: [page], move: 'back', left }; // the board is always the first page
  if (trail.at(-2) === page) return { trail: trail.slice(0, -1), move: 'back', left };
  if (parentOf(left) === page) return { trail: [page], move: 'back', left };
  return { trail: [...trail, page], move: 'on', left };
}
