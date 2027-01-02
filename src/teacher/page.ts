import { CharacterCount, ErrorSummary, NotificationBanner } from 'govuk-frontend';
import { LIMITS } from '../content/check.ts';
import { PLACES, type PlaceId } from '../content/places.ts';
import { isOwnSymbol, isSymbolId, SYMBOLS, symbolUrl } from '../symbols/symbols.ts';
import { find } from '../ui/dom.ts';
import { loadWords, saveWords, sendPicture, type Refused, type Saved } from './saving.ts';
import { shrink, sizeInWords } from './shrink.ts';
import { BOXES, PARTS, partFor, withChanges, wordsOf, type Part, type Pictures, type Words } from './words-form.ts';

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

/** A picture of a photo or video. A video's first picture sits beside it with the same name. */
function stillOf({ file }: { file: string | null }): string {
  return file?.replace('.mp4', '.jpg') ?? '';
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
      const rows: [label: string, ...value: (Node | string)[]][] = [
        ['Words for pupils', place.pupilWords],
        ['Words for teachers and families', place.adultWords],
      ];
      if (place.media) {
        const photo = make('img', '');
        photo.src = stillOf(place.media);
        photo.alt = '';
        rows.push([place.media.kind === 'photo' ? 'Photo' : 'Video', photo, place.media.description]);
      }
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
            ...rows.map(([label, ...value]) =>
              make('div', 'govuk-summary-list__row', make('dt', 'govuk-summary-list__key', label), make('dd', 'govuk-summary-list__value', ...value)),
            ),
          ),
        ),
      );
    }),
  );
  find('#list').hidden = false;

  const saved = placeIn('saved');
  const same = placeIn('same');
  if (saved) showBanner(true, `Your changes to "${content.places[saved].name}" are saved.`, makeLink(`/#${saved}`, "See the pupils' page"));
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

/** A new picture, made smaller and waiting to be sent. `address` is only for showing it on this page. */
type NewPicture = { blob: Blob; address: string };

function openForm({ content, number }: Saved, id: PlaceId) {
  const place = content.places[id];
  const form = find<HTMLFormElement>('#form');
  const before = wordsOf(place);
  const partOf = (part: Part) => find<HTMLInputElement | HTMLTextAreaElement>(`#${part}`);
  const fileIn = (part: 'symbol' | 'file') => find<HTMLInputElement>(`#${part}`).files?.[0];
  const groupOf = (part: Part) => partOf(part).closest<HTMLElement>('.govuk-form-group')!;
  const typed = () => Object.fromEntries(BOXES.map((box) => [box, partOf(box).value])) as Words;
  const title = `${place.name} – Change the words and pictures – Our Classroom`;

  let symbol: Pictures['symbol'] | NewPicture = place.symbol;
  let media: Pictures['media'] | NewPicture = place.media;
  let busy = 0; // how many pictures are being made smaller
  let saving = false;

  document.title = title;
  find('#form-name').textContent = place.name;
  for (const box of BOXES) partOf(box).value = before[box];
  for (const box of BOXES) {
    find(`#${box}-info`).textContent = `You can use up to ${LIMITS[box]} characters.`; // only screen readers get this one
    new CharacterCount(groupOf(box), { maxlength: LIMITS[box] });
  }
  addSymbols();
  showSymbol();
  showMedia();
  find('#back').hidden = false;
  form.hidden = false;

  /** All the symbols, as radio buttons, so the arrow keys work and screen readers say how many there are. */
  function addSymbols() {
    find('#symbols').append(
      ...Object.keys(SYMBOLS).filter(isSymbolId).map((name) => {
        const input = make('input', '');
        Object.assign(input, { type: 'radio', name: 'choice', id: `symbol-${name}`, checked: name === place.symbol, autocomplete: 'off' });
        input.addEventListener('change', () => {
          symbol = name;
          partOf('symbol').value = ''; // the file chosen before isn't used now
          showSymbol();
        });
        const picture = make('img', '');
        Object.assign(picture, { alt: '', width: 500, height: 500, loading: 'lazy', src: symbolUrl(name) });
        const label = make('label', 'govuk-body-s', picture, SYMBOLS[name].label);
        label.htmlFor = input.id;
        return make('div', '', input, label);
      }),
    );
  }

  function showSymbol(note?: string) {
    const isNew = typeof symbol !== 'string';
    find<HTMLImageElement>('#symbol-now').src = typeof symbol === 'string' ? symbolUrl(symbol) : symbol.address;
    const name = typeof symbol === 'string' && !isOwnSymbol(symbol) ? SYMBOLS[symbol].label : 'Your own picture';
    find('#symbol-name').textContent = note ?? name;
    if (isNew) for (const input of document.querySelectorAll<HTMLInputElement>('#symbols input')) input.checked = false;
  }

  function showMedia(note?: string) {
    const isNew = media !== null && 'blob' in media;
    const kind = media && 'kind' in media ? media.kind : 'photo';
    const picture = find<HTMLImageElement>('#photo-now');
    picture.hidden = !media;
    if (media) picture.src = 'blob' in media ? media.address : stillOf(media);
    const old = place.media?.kind;
    find('#photo-note').textContent = note ?? (media ? (kind === 'video' ? 'This place has a video. A photo would take its place.' : '') : old ? `The ${old} will be taken away when you save.` : "There isn't a photo yet.");
    find('#media-kind').textContent = kind;
    groupOf('description').hidden = !media;
    const away = find('#photo-away');
    away.hidden = !media && !old;
    away.textContent = media ? (isNew ? 'Don\'t use this photo' : `Take the ${kind} away`) : `Put the ${old} back`;
  }

  /** Makes a picture smaller as soon as it is chosen, so it can be seen before saving. */
  async function choose(part: 'symbol' | 'file', kind: 'symbol' | 'photo'): Promise<[NewPicture, note: string] | undefined> {
    const file = fileIn(part);
    if (!file) return undefined;
    busy++;
    const blob = await shrink(file, kind);
    busy--;
    if (fileIn(part) !== file) return undefined; // another was chosen while we waited
    if (!blob) {
      partOf(part).value = '';
      const message = "This browser can't open that file. Choose a JPEG or PNG picture.";
      showProblems({ message, problems: [{ place: id, field: part, message }] });
      return undefined;
    }
    showProblem(part, undefined);
    return [{ blob, address: URL.createObjectURL(blob) }, `Ready to save. ${sizeInWords(blob.size)}${blob.size < file.size ? `, down from ${sizeInWords(file.size)}` : ''}.`];
  }

  partOf('symbol').addEventListener('change', async () => {
    const chosen = await choose('symbol', 'symbol');
    if (!chosen) return;
    symbol = chosen[0];
    showSymbol(`Your own picture. ${chosen[1]}`);
  });

  partOf('file').addEventListener('change', async () => {
    const chosen = await choose('file', 'photo');
    if (!chosen) return;
    media = chosen[0];
    // The old description was about the old photo, so it has to be written again.
    if (partOf('description').value === before.description) setDescription('');
    showMedia(chosen[1]);
  });

  find('#photo-away').addEventListener('click', () => {
    const isNew = media !== null && 'blob' in media;
    partOf('file').value = '';
    media = media && !isNew ? null : place.media; // a new photo goes back to what was there before
    if (media && partOf('description').value === '') setDescription(before.description);
    showMedia();
  });

  function setDescription(words: string) {
    partOf('description').value = words;
    partOf('description').dispatchEvent(new Event('keyup')); // so the number of characters left is right
  }

  // Leaving with unsaved changes makes the browser ask first.
  window.addEventListener('beforeunload', (event) => {
    const now = typed();
    const changed = symbol !== place.symbol || media !== place.media || BOXES.some((box) => now[box] !== before[box]);
    if (!saving && changed) event.preventDefault();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (saving || busy > 0) return; // pressed twice, or a picture is still being made smaller
    saving = true;
    const problem = await save();
    if (!problem) return;
    saving = false;
    showProblems(problem);
  });

  /** Sends any new pictures, then saves everything together. Gives what went wrong, if anything did. */
  async function save(): Promise<Refused | undefined> {
    const pictures: Pictures = { symbol: place.symbol, media: null };
    if (typeof symbol === 'string') pictures.symbol = symbol;
    else {
      const sent = await sendPicture(symbol.blob);
      if ('message' in sent) return sent;
      pictures.symbol = sent.file;
    }
    if (media && 'blob' in media) {
      const sent = await sendPicture(media.blob);
      if ('message' in sent) return sent;
      pictures.media = { kind: 'photo', file: sent.file };
    } else pictures.media = media;

    const answer = await saveWords(withChanges(content, id, typed(), pictures), number);
    if ('message' in answer) return answer;
    location.assign(`/teacher.html?${answer.number === number ? 'same' : 'saved'}=${id}`);
    return undefined;
  }

  /** Lists everything to fix at the top, and puts each message beside its box too. */
  function showProblems({ message, problems = [] }: Refused) {
    for (const part of PARTS) showProblem(part, undefined);
    const items = problems.map((problem) => {
      const part = partFor(problem, id);
      if (!part) return make('li', '', problem.message);
      showProblem(part, problem.message);
      const name = part === 'symbol' ? 'Symbol' : groupOf(part).querySelector('label')!.textContent;
      const link = make('a', '', `${name}: ${problem.message}`);
      link.href = `#${part}`;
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

  function showProblem(part: Part, message: string | undefined) {
    const input = partOf(part);
    const errorId = `${part}-error`;
    document.getElementById(errorId)?.remove();
    groupOf(part).classList.toggle('govuk-form-group--error', message !== undefined);
    const kind = input.matches('textarea') ? 'textarea' : input.type === 'file' ? 'file-upload' : 'input';
    input.classList.toggle(`govuk-${kind}--error`, message !== undefined);
    const others = (input.getAttribute('aria-describedby') ?? '').split(' ').filter((name) => name && name !== errorId);
    input.setAttribute('aria-describedby', [...others, ...(message ? [errorId] : [])].join(' '));
    if (!message) return;
    const error = make('p', 'govuk-error-message', make('span', 'govuk-visually-hidden', 'Error: '), message);
    error.id = errorId;
    input.before(error);
  }
}
