import firstWords from '../../content/classroom.json';
import type { ClassroomContent } from './check.ts';
import { PREVIEW, readDraft } from './draft.ts';
import { PLACES } from './places.ts';

// A teacher's saved words arrive inside the page, from the server. Without them, we use the ones the app was built with.
// Both have already been checked, by the server and by the plugin in tools/, so their shape can be trusted here.
const saved = globalThis.document?.querySelector('#saved-words')?.textContent;

/** True inside the teacher's preview. Nobody else has a draft, so this address shows them the usual words. */
export const isPreview = globalThis.location?.search === PREVIEW;
const draft = isPreview ? readDraft()?.content : undefined;

const content = (draft ?? (saved ? JSON.parse(saved) : firstWords)) as ClassroomContent;

/** True if this classroom has no calm corner, so the rooms and pictures leave it out. */
export const hideCalmCorner = content.hideCalmCorner === true;

/** Each place's fixed facts and its words together, in the order pupils see them. */
export const places = PLACES.map((place) => ({ ...place, ...content.places[place.id] }));
