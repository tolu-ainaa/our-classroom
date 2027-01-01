import words from '../../content/classroom.json';
import type { ClassroomContent } from './check.ts';
import { PLACES } from './places.ts';

// The plugin in tools/ has already checked this file, so its shape can be trusted here.
const content = words as ClassroomContent;

/** Each place's fixed facts and its words together, in the order pupils see them. */
export const places = PLACES.map((place) => ({ ...place, ...content.places[place.id] }));
