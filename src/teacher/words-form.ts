import { LIMITS, type ClassroomContent, type Media, type PlaceContent, type Problem } from '../content/check.ts';
import type { PlaceId } from '../content/places.ts';

/** The boxes for words, in order. Each has the same name as its limit in check.ts. */
export const BOXES = ['name', 'pupilWords', 'adultWords', 'description'] as const satisfies (keyof typeof LIMITS)[];

/** Every part of the form that can have a problem beside it. `symbol` and `file` are where pictures are chosen. */
export const PARTS = ['name', 'pupilWords', 'adultWords', 'symbol', 'file', 'description'] as const;

export type Part = (typeof PARTS)[number];
export type Words = Record<(typeof BOXES)[number], string>;

/** The symbol, and the photo or video if there is one. Its description is one of the words. */
export type Pictures = { symbol: PlaceContent['symbol']; media: Pick<Media, 'kind' | 'file'> | null };

export function wordsOf(place: PlaceContent): Words {
  const { name, pupilWords, adultWords, media } = place;
  return { name, pupilWords, adultWords, description: media?.description ?? '' };
}

/** Takes out spaces nobody meant to type. New lines become spaces, as pupils see one line. */
export const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();

/** The whole classroom with one place changed. Every other place stays the same. */
export function withChanges(content: ClassroomContent, id: PlaceId, words: Words, { symbol, media }: Pictures): ClassroomContent {
  const { name, pupilWords, adultWords, description } = words;
  const changed: PlaceContent = {
    name: tidy(name),
    pupilWords: tidy(pupilWords),
    adultWords: tidy(adultWords),
    symbol,
    media: media && { kind: media.kind, file: media.file, description: tidy(description) },
  };
  return { ...content, places: { ...content.places, [id]: changed } };
}

/** The whole classroom, with or without its calm corner. */
export function withCalmCorner({ hideCalmCorner, ...rest }: ClassroomContent, shown: boolean): ClassroomContent {
  return shown ? rest : { ...rest, hideCalmCorner: true };
}

/** True if nothing is different, so there is nothing to publish. */
export const isSamePlace = (a: PlaceContent, b: PlaceContent) =>
  a.symbol === b.symbol && a.media?.kind === b.media?.kind && a.media?.file === b.media?.file && BOXES.every((box) => wordsOf(a)[box] === wordsOf(b)[box]);

/** Which part of the form a problem belongs beside, if it is about this place. */
export function partFor({ place, field }: Problem, id: PlaceId): Part | undefined {
  const name = field?.replace('media.', '');
  return place === id ? PARTS.find((part) => part === name) : undefined;
}
