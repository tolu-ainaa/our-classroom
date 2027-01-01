type Step = {
  /** The pages open now, from the first to the newest. */
  trail: readonly string[];
  move: 'start' | 'on' | 'back' | 'stay';
  /** The page somebody just left. */
  left: string | undefined;
};

/** Works out whether a new address means going on to a page, back to the last one, or staying. */
export function step(trail: readonly string[], page: string): Step {
  const left = trail.at(-1);
  if (left === undefined) return { trail: [page], move: 'start', left };
  if (left === page) return { trail, move: 'stay', left };
  if (page === 'board') return { trail: [page], move: 'back', left }; // the board is always the first page
  if (trail.at(-2) === page) return { trail: trail.slice(0, -1), move: 'back', left };
  if (left === 'walk' && page === 'look') return { trail: [page], move: 'back', left }; // walking was opened from a shared link
  return { trail: [...trail, page], move: 'on', left };
}
