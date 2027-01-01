/** One question: the card to find, and the cards on the board, in order. */
export type Round<Card> = { find: Card; cards: readonly Card[] };

const ON_BOARD = 3;

/** A new list in a mixed-up order. */
function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const mixed = [...list];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j]!, mixed[i]!];
  }
  return mixed;
}

/**
 * Asks for every card once, in a mixed-up order, before asking for any of them again.
 * Two cards with the same symbol are never on the board together, as both would look right.
 */
export function createRounds<Card extends { symbol: string }>(cards: readonly Card[], random = Math.random) {
  let waiting: Card[] = [];
  let last: Card | undefined;

  return (): Round<Card> => {
    if (waiting.length === 0) {
      waiting = shuffle(cards, random);
      if (waiting[0] === last) waiting.push(waiting.shift()!); // never the same question twice running
    }
    const find = waiting.shift()!;
    last = find;
    const others: Card[] = [];
    for (const card of shuffle(cards, random)) {
      const isNew = [find, ...others].every(({ symbol }) => symbol !== card.symbol);
      if (isNew && others.length < ON_BOARD - 1) others.push(card);
    }
    return { find, cards: shuffle([find, ...others], random) };
  };
}
