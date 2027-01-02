import type { ClassroomContent } from './check.ts';
import type { CALM_CORNER, PlaceId } from './places.ts';

/** What a teacher is changing. */
export type Subject = PlaceId | typeof CALM_CORNER.id;

/** A change nobody has published yet. `basedOn` is the version the teacher started from. */
export type Draft = { place: Subject; basedOn: number; content: ClassroomContent };

const DRAFT = 'our-classroom-draft';

/** The pupils' pages, but with the teacher's draft in them: /?preview#pegs. */
export const PREVIEW = '?preview';

/** The draft stays in this browser tab, so nobody else can see it, and closing the tab throws it away. */
export const saveDraft = (draft: Draft) => sessionStorage.setItem(DRAFT, JSON.stringify(draft));

export function readDraft(): Draft | undefined {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null') ?? undefined;
  } catch {
    return undefined; // the browser is set to store nothing
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT);
  } catch {
    // Nothing was stored.
  }
}
