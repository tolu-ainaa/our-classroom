import { LIMITS, type ClassroomContent, type PlaceContent, type Problem } from '../content/check.ts';
import type { PlaceId } from '../content/places.ts';

/** The boxes on the form, in order. Each has the same name as its limit in check.ts. */
export const BOXES = ['name', 'pupilWords', 'adultWords', 'description'] as const satisfies (keyof typeof LIMITS)[];

export type Box = (typeof BOXES)[number];
export type Words = Record<Box, string>;

export function wordsOf(place: PlaceContent): Words {
  const { name, pupilWords, adultWords, media } = place;
  return { name, pupilWords, adultWords, description: media?.description ?? '' };
}

/** Takes out spaces nobody meant to type. New lines become spaces, as pupils see one line. */
export const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();

/** The whole classroom with one place's words changed. Its symbol, photo and every other place stay the same. */
export function withWords(content: ClassroomContent, id: PlaceId, words: Words): ClassroomContent {
  const place = content.places[id];
  const { name, pupilWords, adultWords, description } = words;
  const media = place.media && { ...place.media, description: tidy(description) };
  const changed = { ...place, name: tidy(name), pupilWords: tidy(pupilWords), adultWords: tidy(adultWords), media };
  return { ...content, places: { ...content.places, [id]: changed } };
}

/** Which box a problem belongs beside, if it belongs to one of this place's boxes. */
export function boxFor({ place, field }: Problem, id: PlaceId): Box | undefined {
  const name = field?.replace('media.', '');
  return place === id ? BOXES.find((box) => box === name) : undefined;
}
