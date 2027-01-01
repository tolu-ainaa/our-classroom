/** How many times to go through all the choices with no press, before resting. */
export const ROUNDS = 3;

type Page<Choice> = {
  /** The choices now, in order: on the page, or inside a group such as the crayons. */
  choices(group: Choice | undefined): readonly Choice[];
  isGroup(choice: Choice): boolean;
  /** Where to begin on a page, usually after the button that was pressed last. */
  first(choices: readonly Choice[]): Choice | undefined;
  /** Lights up one choice, or none while resting. */
  light(choice: Choice | undefined, group: Choice | undefined): void;
  /** Presses a choice. Gives back true if that finishes with its group, as picking a crayon does. */
  pick(choice: Choice): boolean;
};

/**
 * Lights up one choice at a time, so that one switch can pick any of them. It knows nothing about the page
 * or about time: whoever uses it calls `tick` when it's time to move on, and `press` for the switch.
 */
export function createScanner<Choice>(page: Page<Choice>) {
  let at: Choice | undefined;
  let group: Choice | undefined;
  let passed = 0; // choices lit since the last press

  const go = (choice: Choice | undefined, inside?: Choice) => {
    at = choice;
    group = inside;
    page.light(at, group);
  };
  const rest = () => {
    passed = 0;
    go(undefined);
  };
  const start = () => {
    passed = 0;
    go(page.first(page.choices(undefined)));
  };
  const leave = () => {
    const choices = page.choices(undefined);
    const index = choices.indexOf(group!);
    passed = 0;
    go(index < 0 ? page.first(choices) : choices[(index + 1) % choices.length]);
  };

  return {
    start,
    rest,
    isResting: () => at === undefined,

    /** Moves on to the next choice. */
    tick() {
      if (at === undefined) return;
      const choices = page.choices(group);
      passed++;
      if (group !== undefined && passed >= choices.length) return leave(); // once round a group, then out again
      if (passed >= choices.length * ROUNDS) return rest();
      const index = choices.indexOf(at);
      // The choice may have gone from the page, such as a button that has done its job.
      go(index < 0 ? (group === undefined ? page.first(choices) : choices[0]) : choices[(index + 1) % choices.length], group);
    },

    /** The switch: picks the lit choice, goes into a lit group, or wakes up. */
    press() {
      if (at === undefined) return start();
      passed = 0;
      if (group === undefined && page.isGroup(at)) {
        const [choice] = page.choices(at);
        if (choice !== undefined) go(choice, at);
        return;
      }
      const inside = group;
      const finished = page.pick(at);
      if (inside !== undefined && finished) leave();
    },
  };
}
