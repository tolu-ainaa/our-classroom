import { places } from '../content/content.ts';
import { BOARD_CORNERS } from '../content/whiteboard.ts';
import { createRounds } from '../play/match.ts';
import type { Round } from '../play/match.ts';
import { isOwnSymbol, SYMBOLS, symbolUrl } from '../symbols/symbols.ts';
import { find } from './dom.ts';
import { showStage, watchStage } from './stage.ts';

export const MATCH_ADDRESS = '#match';

type Card = (typeof places)[number];

/** "the coat". We don't know what a teacher's own symbol shows, so that one goes by the name on its button. */
const nameOf = ({ symbol, name }: Card) => (isOwnSymbol(symbol) ? name : `the ${SYMBOLS[symbol].label.toLowerCase()}`);

/** Sets up the matching game on the whiteboard. There is no timer and no score, and a wrong card changes nothing. */
export function setUpMatch() {
  const heading = find('#match-name');
  const symbol = find<HTMLImageElement>('#match-symbol');
  const board = find('#match-cards');
  const message = find('#match-message');
  const answer = find('#match-answer');
  const go = find<HTMLAnchorElement>('#match-go');
  const nextRound = createRounds(places);

  const choose = (round: Round<Card>, card: Card, button: HTMLButtonElement) => {
    if (card !== round.find) {
      message.textContent = `That's ${nameOf(card)}. Try again.`;
      return;
    }
    message.textContent = `Yes, ${nameOf(card)}!`;
    button.classList.add('found');
    for (const other of board.querySelectorAll('button')) other.disabled = other !== button;
    answer.classList.add('ready');
  };

  const ask = () => {
    const round = nextRound();
    const { id, name, symbol: wanted } = round.find;
    heading.textContent = `Find ${nameOf(round.find)}`;
    symbol.src = symbolUrl(wanted);
    message.textContent = 'Press it on the board.';
    answer.classList.remove('ready');
    go.href = `#${id}`;
    go.dataset.place = id;
    find<HTMLImageElement>('#match-go img').src = symbolUrl(wanted);
    find('#match-go span').textContent = name;
    board.replaceChildren(
      ...round.cards.map((card) => {
        const button = document.createElement('button');
        button.type = 'button';
        const picture = document.createElement('img');
        picture.src = symbolUrl(card.symbol);
        picture.alt = isOwnSymbol(card.symbol) ? card.name : SYMBOLS[card.symbol].label;
        button.append(picture);
        button.addEventListener('click', () => choose(round, card, button));
        return button;
      }),
    );
  };

  find('#match-next').addEventListener('click', () => {
    ask();
    heading.focus({ preventScroll: true }); // the button has gone, so start from the new question
  });

  // The cards wait until the view stands still, and then sit on the 3D whiteboard.
  watchStage((still, findPoint) => {
    const ready = still?.spot === 'match';
    board.classList.toggle('ready', ready);
    if (!ready) return;
    const [start, end] = BOARD_CORNERS.map((corner) => findPoint(corner)) as [ReturnType<typeof findPoint>, ReturnType<typeof findPoint>];
    board.style.inset = `${start.down * 100}% ${(1 - end.across) * 100}% ${(1 - end.down) * 100}% ${start.across * 100}%`;
  });

  return {
    /** `fromTheStart` asks a new question. Coming back carries on with the same one. */
    async open(fromTheStart: boolean) {
      if (fromTheStart) ask();
      const shown = await showStage(find('#match .window'), 'classroom', 'match', 'The whiteboard in the classroom.');
      if (shown === false) board.classList.add('ready'); // the game doesn't need the 3D room
    },
  };
}
