import { clearDraft, type Subject } from '../content/draft.ts';
import { CALM_CORNER, PLACES } from '../content/places.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { find } from '../ui/dom.ts';
import { inWords, make, makeButton, makeLink, nameOf, pageOf, showBanner, stillOf } from './parts.ts';
import type { Saved } from './saving.ts';
import { putBackTheOneBefore } from './versions.ts';

type Row = [label: string, ...value: (Node | string)[]];

/** A box with a symbol, a name, a "Change" link and a few rows of facts. */
function makeCard(id: Subject, name: string, symbol: string, rows: Row[]) {
  const picture = make('img', '');
  picture.src = symbol;
  picture.alt = '';
  return make(
    'div',
    'govuk-summary-card',
    make(
      'div',
      'govuk-summary-card__title-wrapper',
      make('h2', 'govuk-summary-card__title', picture, name),
      make('div', 'govuk-summary-card__actions', makeLink(`/teacher.html?place=${id}`, 'Change', name)),
    ),
    make(
      'div',
      'govuk-summary-card__content',
      make(
        'dl',
        'govuk-summary-list',
        ...rows.map(([label, ...value]) =>
          make('div', 'govuk-summary-list__row', make('dt', 'govuk-summary-list__key', label), make('dd', 'govuk-summary-list__value', ...value)),
        ),
      ),
    ),
  );
}

/** The five places. `address` may hold news to tell the teacher, from the page they have just left. */
export function openList({ content, number, savedAt }: Saved, address: URLSearchParams) {
  clearDraft(); // somebody here has finished with it, or cancelled
  find('#last-saved').textContent = savedAt ? `Last changed on ${inWords(savedAt)}.` : 'Nothing has been changed yet.';
  find('#to-versions').hidden = savedAt === null;

  find('#cards').append(
    ...PLACES.map(({ id }) => {
      const place = content.places[id];
      const rows: Row[] = [
        ['Words for pupils', place.pupilWords],
        ['Words for teachers and families', place.adultWords],
      ];
      if (place.media) {
        const photo = make('img', '');
        photo.src = stillOf(place.media);
        photo.alt = '';
        rows.push([place.media.kind === 'photo' ? 'Photo' : 'Video', photo, place.media.description]);
      }
      return makeCard(id, place.name, symbolUrl(place.symbol), rows);
    }),
  );
  const shown = content.hideCalmCorner ? 'Left out. The "Quiet" button still works.' : 'Shown';
  find('#extras').append(makeCard(CALM_CORNER.id, CALM_CORNER.name, symbolUrl('calm'), [['In the room', shown]]));
  find('#list').hidden = false;

  const nameIn = (news: string) => [...PLACES, CALM_CORNER].filter(({ id }) => id === address.get(news)).map(({ id }) => ({ id, name: nameOf(content, id) }))[0];
  const published = nameIn('published');
  const same = nameIn('same');
  const undo = makeButton('Undo', () => putBackTheOneBefore(number));
  if (published) showBanner('Published', true, `Pupils and families can see your changes to "${published.name}" now.`, makeLink(`/${pageOf(published.id)}`, "See the pupils' page"), undo);
  else if (address.has('back')) showBanner('Put back', true, 'Pupils and families can see the older version now.', makeLink('/', "See the pupils' page"), undo);
  else if (same) showBanner('Not changed', false, `Nothing was different for "${same.name}".`);
  history.replaceState(null, '', '/teacher.html'); // so that refreshing doesn't say it again
}
