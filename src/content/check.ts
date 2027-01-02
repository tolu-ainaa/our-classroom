import { isOwnSymbol, isSymbolId, type OwnSymbol, type SymbolId } from '../symbols/symbols.ts';
import { PLACES, type PlaceId } from './places.ts';

export type Media = {
  kind: 'photo' | 'video';
  /** null until somebody supplies the file. */
  file: string | null;
  /** For people who can't see it. */
  description: string;
};

export type PlaceContent = {
  name: string;
  pupilWords: string;
  adultWords: string;
  symbol: SymbolId | OwnSymbol;
  media: Media | null;
};

export type ClassroomContent = {
  version: 1;
  places: Record<PlaceId, PlaceContent>;
  /** Only there when the real classroom has no calm corner. The "Quiet" button always stays. */
  hideCalmCorner?: true;
};

/** Something to fix. `place` and `field` say where, so a form can show the message beside the right box. */
export type Problem = { place?: string; field?: string; message: string };

/** The most characters allowed. Short words keep the pupils' buttons large on a phone. */
export const LIMITS = { name: 16, pupilWords: 60, adultWords: 240, description: 160 } as const;

/** The longest single word a name can have. Longer ones don't fit on a button on a small phone. */
export const LONGEST_WORD = 10;

const PLACE_FIELDS = ['name', 'pupilWords', 'adultWords', 'symbol', 'media'];
const MEDIA_FIELDS = ['kind', 'file', 'description'];

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function textProblem(value: unknown, limit: number): string | undefined {
  if (value === undefined) return 'This is missing. Add some words.';
  if (typeof value !== 'string') return 'This must be words inside "quotation marks".';
  if (value.trim() === '') return 'This is empty. Add some words.';
  if (value.length > limit) return `This is ${value.length} characters long. Keep it to ${limit} or fewer.`;
  return undefined;
}

/** Finds every mistake at once, so nobody has to fix one just to discover the next. */
export function checkContent(content: unknown): Problem[] {
  if (!isFields(content) || !isFields(content.places)) return [{ message: 'The list of places is missing.' }];
  const { places } = content;
  const problems: Problem[] = [];

  if (content.version !== 1) problems.push({ field: 'version', message: 'This must be the number 1.' });

  if (content.hideCalmCorner !== undefined && content.hideCalmCorner !== true) {
    problems.push({ field: 'hideCalmCorner', message: 'This must be true, or left out.' });
  }

  for (const id of Object.keys(places)) {
    if (!PLACES.some((place) => place.id === id)) {
      const known = PLACES.map((place) => place.id).join(', ');
      problems.push({ place: id, message: `There is no place with this id. The places are: ${known}.` });
    }
  }

  for (const { id } of PLACES) {
    const place = places[id];
    if (!isFields(place)) {
      problems.push({ place: id, message: 'This place is missing. Pupils need all five.' });
      continue;
    }
    const add = (field: string, message: string | undefined) => {
      if (message) problems.push({ place: id, field, message });
    };

    for (const field of ['name', 'pupilWords', 'adultWords'] as const) {
      add(field, textProblem(place[field], LIMITS[field]));
    }
    const longWord = typeof place.name === 'string' && place.name.split(/\s+/).find((word) => word.length > LONGEST_WORD);
    if (longWord && !problems.some((problem) => problem.place === id && problem.field === 'name')) {
      add('name', `"${longWord}" is too long to fit on a button. Use words of ${LONGEST_WORD} letters or fewer.`);
    }
    add('symbol', textProblem(place.symbol, 40));
    if (typeof place.symbol === 'string' && place.symbol.trim() !== '' && !isSymbolId(place.symbol) && !isOwnSymbol(place.symbol)) {
      add('symbol', `There is no symbol called "${place.symbol}". The symbols page shows the ones to choose from.`);
    }
    for (const field of Object.keys(place)) {
      if (!PLACE_FIELDS.includes(field)) add(field, `This isn't a field we use. Check the spelling: ${PLACE_FIELDS.join(', ')}.`);
    }

    const { media } = place;
    if (media === null) continue;
    if (!isFields(media)) {
      add('media', 'This must be a photo, a video, or null for neither.');
      continue;
    }
    if (media.kind !== 'photo' && media.kind !== 'video') add('media.kind', 'This must be "photo" or "video".');
    if (media.file !== null) {
      const problem = textProblem(media.file, 200);
      add('media.file', problem);
      // Only our own files, so a page for pupils can never show something from another website.
      const ending = media.kind === 'video' ? 'mp4' : 'jpg';
      if (!problem && !new RegExp(`^/media/[\\w-]+\\.${ending}$`).test(media.file as string)) {
        add('media.file', `This must be a ${ending} file in the media folder, such as /media/pegs.${ending}.`);
      }
    }
    add('media.description', textProblem(media.description, LIMITS.description));
    for (const field of Object.keys(media)) {
      if (!MEDIA_FIELDS.includes(field)) add(`media.${field}`, `This isn't a field we use. Check the spelling: ${MEDIA_FIELDS.join(', ')}.`);
    }
  }
  return problems;
}

/** Every photo, video and teacher's own symbol, and where each is used. */
export function picturesIn({ places }: ClassroomContent): { place: PlaceId; field: string; file: string }[] {
  return PLACES.flatMap(({ id }) => {
    const { symbol, media } = places[id];
    return [
      ...(isOwnSymbol(symbol) ? [{ place: id, field: 'symbol', file: symbol }] : []),
      ...(media?.file ? [{ place: id, field: 'media.file', file: media.file }] : []),
    ];
  });
}

/** Turns the text of the content file into content, or explains what to fix. */
export function parseContent(text: string): ClassroomContent {
  let content: unknown;
  try {
    content = JSON.parse(text);
  } catch (error) {
    const line = /line (\d+)/.exec(String(error))?.[1];
    const where = line ? ` near line ${line}` : '';
    throw new Error(
      `The words file can't be read. Look${where} for a missing comma, a missing quotation mark, or a comma after the last item.`,
    );
  }
  const problems = checkContent(content);
  if (problems.length > 0) throw new Error(describeProblems(problems));
  return content as ClassroomContent;
}

export function describeProblems(problems: Problem[]): string {
  const count = problems.length === 1 ? 'There is 1 thing' : `There are ${problems.length} things`;
  const lines = problems.map(({ place, field, message }) => `  ${[place, field].filter(Boolean).join(' > ')}: ${message}`.replace('  : ', '  '));
  return [`${count} to fix in content/classroom.json:`, ...lines].join('\n');
}
