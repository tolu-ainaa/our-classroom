import { places } from '../content/content.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { find } from './dom.ts';
import { lookAddress } from './look.ts';

/** The places, then "Look around" last, so the five places never move. */
const BUTTONS = [
  ...places.map(({ id, name, symbol }) => ({ colour: id, name, symbol, address: `#${id}` })),
  { colour: 'look', name: 'Look around', symbol: 'look', address: lookAddress('classroom') },
] as const;

/** Fills the board with big picture buttons. They are links, so the phone's back button works. */
export function fillBoard() {
  find('#places').append(
    ...BUTTONS.map(({ colour, name, symbol, address }) => {
      const picture = document.createElement('img');
      picture.src = symbolUrl(symbol);
      picture.alt = ''; // the name is written underneath

      const label = document.createElement('span');
      label.textContent = name;

      const button = document.createElement('a');
      button.className = 'button';
      button.href = address;
      button.dataset.place = colour;
      button.append(picture, label);

      const item = document.createElement('li');
      item.append(button);
      return item;
    }),
  );
}
