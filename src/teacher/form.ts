import { CharacterCount } from 'govuk-frontend';
import { checkContent, LIMITS } from '../content/check.ts';
import { readDraft, saveDraft } from '../content/draft.ts';
import type { PlaceId } from '../content/places.ts';
import { isOwnSymbol, isSymbolId, SYMBOLS, symbolUrl } from '../symbols/symbols.ts';
import { find } from '../ui/dom.ts';
import { make, showErrors, stillOf } from './parts.ts';
import { sendPicture, type Refused, type Saved } from './saving.ts';
import { shrink, sizeInWords } from './shrink.ts';
import { BOXES, isSamePlace, PARTS, partFor, withChanges, wordsOf, type Part, type Pictures, type Words } from './words-form.ts';

/** A new picture, made smaller and waiting to be sent. `address` is only for showing it on this page. */
type NewPicture = { blob: Blob; address: string };

/** The form for one place. Coming back from the preview carries on with the same draft. */
export function openForm({ content, number }: Saved, id: PlaceId) {
  const place = content.places[id];
  const draft = readDraft();
  const start = draft?.place === id ? draft.content.places[id] : place;
  const form = find<HTMLFormElement>('#form');
  const before = wordsOf(place);
  const partOf = (part: Part) => find<HTMLInputElement | HTMLTextAreaElement>(`#${part}`);
  const fileIn = (part: 'symbol' | 'file') => find<HTMLInputElement>(`#${part}`).files?.[0];
  const groupOf = (part: Part) => partOf(part).closest<HTMLElement>('.govuk-form-group')!;
  const typed = () => Object.fromEntries(BOXES.map((box) => [box, partOf(box).value])) as Words;

  let symbol: Pictures['symbol'] | NewPicture = start.symbol;
  let media: Pictures['media'] | NewPicture = start.media;
  let busy = 0; // how many pictures are being made smaller
  let leaving = false; // on purpose, so the browser needn't ask

  document.title = `${place.name} – Change the words and pictures – Our Classroom`;
  find('#form-name').textContent = place.name;
  for (const box of BOXES) partOf(box).value = wordsOf(start)[box];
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
        Object.assign(input, { type: 'radio', name: 'choice', id: `symbol-${name}`, checked: name === start.symbol, autocomplete: 'off' });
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
    find('#photo-note').textContent = note ?? (media ? (kind === 'video' ? 'This place has a video. A photo would take its place.' : '') : old ? `The ${old} will be taken away when you publish.` : "There isn't a photo yet.");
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
    return [{ blob, address: URL.createObjectURL(blob) }, `Ready. ${sizeInWords(blob.size)}${blob.size < file.size ? `, down from ${sizeInWords(file.size)}` : ''}.`];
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
    if ([before.description, wordsOf(start).description].includes(partOf('description').value)) setDescription('');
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

  // Leaving with changes nobody has published makes the browser ask first.
  window.addEventListener('beforeunload', (event) => {
    const now = typed();
    const changed = symbol !== place.symbol || media !== place.media || BOXES.some((box) => now[box] !== before[box]);
    if (!leaving && changed) event.preventDefault();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (leaving || busy > 0) return; // pressed twice, or a picture is still being made smaller
    leaving = true;
    const problem = await preview();
    if (!problem) return;
    leaving = false;
    showProblems(problem);
  });

  /** Checks the words, sends any new pictures, and opens the preview. Gives what went wrong, if anything did. */
  async function preview(): Promise<Refused | undefined> {
    // The pictures have no address until they are sent, so check the words with the old ones first.
    const waiting: Pictures = { symbol: typeof symbol === 'string' ? symbol : place.symbol, media: media && 'blob' in media ? { kind: 'photo', file: null } : media };
    const problems = checkContent(withChanges(content, id, typed(), waiting));
    if (problems.length > 0) return { message: '', problems };

    if (typeof symbol !== 'string') {
      const sent = await sendPicture(symbol.blob);
      if ('message' in sent) return sent;
      waiting.symbol = sent.file;
    }
    if (media && 'blob' in media) {
      const sent = await sendPicture(media.blob);
      if ('message' in sent) return sent;
      waiting.media = { kind: 'photo', file: sent.file };
    }

    const changed = withChanges(content, id, typed(), waiting);
    if (isSamePlace(changed.places[id], place)) {
      location.assign(`/teacher.html?same=${id}`);
      return undefined;
    }
    try {
      saveDraft({ place: id, basedOn: number, content: changed });
    } catch {
      return { message: "The preview can't open, because this browser is set to store nothing. Turn on site data for this page, then try again." };
    }
    location.assign(`/teacher.html?preview=${id}`);
    return undefined;
  }

  /** Lists everything to fix at the top, and puts each message beside its box too. */
  function showProblems({ message, problems = [] }: Refused) {
    for (const part of PARTS) showProblem(part, undefined);
    const items = problems.map((problem) => {
      const part = partFor(problem, id);
      if (!part) return problem.message;
      showProblem(part, problem.message);
      const name = part === 'symbol' ? 'Symbol' : groupOf(part).querySelector('label')!.textContent;
      const link = make('a', '', `${name}: ${problem.message}`);
      link.href = `#${part}`;
      return link;
    });
    showErrors(items.length > 0 ? items : [message]);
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
