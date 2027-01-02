import { places } from '../content/content.ts';
import { isSymbolId, SYMBOLS, symbolUrl, type SymbolId } from './symbols.ts';

const usedBy = (id: SymbolId) => places.filter(({ symbol }) => symbol === id).map(({ name }) => name);

const inUse = places.map(({ symbol }) => symbol).filter(isSymbolId); // a teacher's own symbols aren't from ARASAAC
const all = Object.keys(SYMBOLS).filter(isSymbolId);

document.querySelector('#symbols')!.append(
  ...Array.from(new Set([...inUse, ...all]), createCard), // a Set keeps only the first of each
);

function createCard(id: SymbolId): HTMLLIElement {
  const picture = document.createElement('img');
  picture.src = symbolUrl(id);
  picture.alt = ''; // the name is written underneath
  picture.width = picture.height = 500;
  picture.loading = 'lazy'; // phones only download the ones they scroll to

  const label = document.createElement('strong');
  label.textContent = SYMBOLS[id].label;

  const card = document.createElement('li');
  card.append(picture, label);

  const names = usedBy(id);
  if (names.length > 0) {
    const note = document.createElement('span');
    note.textContent = `Used for: ${names.join(', ')}`;
    card.append(note);
  }
  return card;
}
