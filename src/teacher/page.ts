import { CharacterCount, ErrorSummary, NotificationBanner } from 'govuk-frontend';
import { LIMITS } from '../content/check.ts';
import { PLACES, type PlaceId } from '../content/places.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { find } from '../ui/dom.ts';
import { loadWords, saveWords, type Refused, type Saved } from './saving.ts';
import { BOXES, boxFor, withWords, wordsOf, type Box, type Words } from './words-form.ts';

/**
 * /teacher.html lists the five places, and /teacher.html?place=pegs is the form for one.
 * They are separate page loads, so Back and the browser's own "Leave this page?" question just work.
 */
const address = new URLSearchParams(location.search);
const placeIn = (name: string): PlaceId | undefined => PLACES.find(({ id }) => id === address.get(name))?.id;

document.body.classList.add('govuk-frontend-supported'); // the Design System's code looks for this

const opened = await loadWords();
if ('message' in opened) {
  find('#closed-why').textContent = opened.message;
  find('#closed').hidden = false;
} else {
  const id = placeIn('place');
  if (id) openForm(opened, id);
  else openList(opened);
}

/** Makes an element. Words always go in as text, so nothing a teacher types can become part of the page's code. */
function make<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className: string, ...inside: (Node | string)[]) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...inside);
  return element;
}

function makeLink(href: string, text: string, hidden = '') {
  const link = make('a', 'govuk-link', text);
  link.href = href;
  if (hidden) link.append(make('span', 'govuk-visually-hidden', ` ${hidden}`)); // so "Change" five times in a row makes sense
  return link;
}

function openList({ content, savedAt }: Saved) {
  const when = savedAt && new Date(savedAt).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' });
  find('#last-saved').textContent = when ? `Last changed on ${when}.` : 'Nothing has been changed yet.';

  find('#cards').append(
    ...PLACES.map(({ id }) => {
      const place = content.places[id];
      const picture = make('img', '');
      picture.src = symbolUrl(place.symbol);
      picture.alt = '';
      const rows = [
        ['Words for pupils', place.pupilWords],
        ['Words for teachers and families', place.adultWords],
        ...(place.media ? [[`What the ${place.media.kind} shows`, place.media.description]] : []),
      ];
      return make(
        'div',
        'govuk-summary-card',
        make(
          'div',
          'govuk-summary-card__title-wrapper',
          make('h2', 'govuk-summary-card__title', picture, place.name),
          make('div', 'govuk-summary-card__actions', makeLink(`/teacher.html?place=${id}`, 'Change', place.name)),
        ),
        make(
          'div',
          'govuk-summary-card__content',
          make(
            'dl',
            'govuk-summary-list',
            ...rows.map(([label = '', words = '']) =>
              make('div', 'govuk-summary-list__row', make('dt', 'govuk-summary-list__key', label), make('dd', 'govuk-summary-list__value', words)),
            ),
          ),
        ),
      );
    }),
  );
  find('#list').hidden = false;

  const saved = placeIn('saved');
  const same = placeIn('same');
  if (saved) showBanner(true, `The new words for "${content.places[saved].name}" are saved.`, makeLink(`/#${saved}`, "See the pupils' page"));
  else if (same) showBanner(false, `Nothing was different for "${content.places[same].name}", so nothing was saved.`);
  history.replaceState(null, '', '/teacher.html'); // so that refreshing doesn't say it again
}

function showBanner(good: boolean, text: string, link?: HTMLAnchorElement) {
  const title = make('h2', 'govuk-notification-banner__title', good ? 'Saved' : 'Not changed');
  title.id = 'banner-title';
  const words = make('p', 'govuk-notification-banner__heading', text);
  link?.classList.replace('govuk-link', 'govuk-notification-banner__link');
  if (link) words.append(' ', link);
  const banner = make(
    'div',
    `govuk-notification-banner${good ? ' govuk-notification-banner--success' : ''}`,
    make('div', 'govuk-notification-banner__header', title),
    make('div', 'govuk-notification-banner__content', words),
  );
  banner.setAttribute('role', 'alert');
  banner.setAttribute('aria-labelledby', title.id);
  find('#message').replaceChildren(banner);
  new NotificationBanner(banner); // moves focus to it, so screen readers read it out
}

function openForm({ content, number }: Saved, id: PlaceId) {
  const place = content.places[id];
  const form = find<HTMLFormElement>('#form');
  const before = wordsOf(place);
  const boxes = BOXES.filter((box) => box !== 'description' || place.media);
  const inputFor = (box: Box) => find<HTMLInputElement | HTMLTextAreaElement>(`#${box}`);
  const groupFor = (box: Box) => inputFor(box).closest<HTMLElement>('.govuk-form-group')!;
  const typed = () => Object.fromEntries(BOXES.map((box) => [box, inputFor(box).value])) as Words;
  const title = `${place.name} – Change the words – Our Classroom`;
  let saving = false;

  document.title = title;
  find('#form-name').textContent = place.name;
  find('#media-kind').textContent = place.media?.kind ?? '';
  groupFor('description').hidden = !place.media;
  for (const box of BOXES) inputFor(box).value = before[box];
  for (const box of boxes) new CharacterCount(groupFor(box), { maxlength: LIMITS[box] });
  find('#back').hidden = false;
  form.hidden = false;

  // Leaving with unsaved words makes the browser ask first.
  window.addEventListener('beforeunload', (event) => {
    const now = typed();
    if (!saving && boxes.some((box) => now[box] !== before[box])) event.preventDefault();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (saving) return; // pressed twice
    saving = true;
    const answer = await saveWords(withWords(content, id, typed()), number);
    if ('message' in answer) {
      saving = false;
      return showProblems(answer);
    }
    location.assign(`/teacher.html?${answer.number === number ? 'same' : 'saved'}=${id}`);
  });

  /** Lists everything to fix at the top, and puts each message beside its box too. */
  function showProblems({ message, problems = [] }: Refused) {
    for (const box of boxes) showProblem(box, undefined);
    const items = problems.map((problem) => {
      const box = boxFor(problem, id);
      if (!box) return make('li', '', problem.message);
      showProblem(box, problem.message);
      const link = make('a', '', `${groupFor(box).querySelector('label')!.textContent}: ${problem.message}`);
      link.href = `#${box}`;
      return make('li', '', link);
    });
    if (items.length === 0) items.push(make('li', '', message));

    const inside = make(
      'div',
      '',
      make('h2', 'govuk-error-summary__title', 'There is a problem'),
      make('div', 'govuk-error-summary__body', make('ul', 'govuk-list govuk-error-summary__list', ...items)),
    );
    inside.setAttribute('role', 'alert');
    const summary = make('div', 'govuk-error-summary', inside);
    find('#message').replaceChildren(summary);
    new ErrorSummary(summary); // moves focus to it, and makes its links go to the boxes
    document.title = `Error: ${title}`;
  }

  function showProblem(box: Box, message: string | undefined) {
    const input = inputFor(box);
    const errorId = `${box}-error`;
    document.getElementById(errorId)?.remove();
    groupFor(box).classList.toggle('govuk-form-group--error', message !== undefined);
    input.classList.toggle(input.matches('textarea') ? 'govuk-textarea--error' : 'govuk-input--error', message !== undefined);
    const others = (input.getAttribute('aria-describedby') ?? '').split(' ').filter((name) => name !== errorId);
    input.setAttribute('aria-describedby', [...others, ...(message ? [errorId] : [])].join(' '));
    if (!message) return;
    const error = make('p', 'govuk-error-message', make('span', 'govuk-visually-hidden', 'Error: '), message);
    error.id = errorId;
    input.before(error);
  }
}
