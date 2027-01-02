import type { ClassroomContent, Problem } from '../content/check.ts';
import type { OwnSymbol } from '../symbols/symbols.ts';

/** What the server sends back: server/api.ts has the other half. */
export type Saved = { number: number; savedAt: string | null; content: ClassroomContent };
export type Refused = { message: string; problems?: Problem[]; outOfDate?: true };

const NO_ANSWER = "Our Classroom isn't answering. Check that it is still running on this computer, then try again.";

async function ask<Answer>(address: string, options?: RequestInit): Promise<Answer | Refused> {
  try {
    const answer = await fetch(address, options);
    return (await answer.json()) as Answer | Refused;
  } catch {
    return { message: NO_ANSWER }; // it has stopped, or this copy has no server behind it
  }
}

/** One line in the list of older versions. `changed` is the names of the places that were different from the one before. */
export type Line = { number: number; savedAt: string | null; changed: string[] };

export const loadVersions = () => ask<{ versions: Line[] }>('/api/versions');
export const loadVersion = (number: number) => ask<Saved>(`/api/versions/${number}`);

export const loadWords = () => ask<Saved>('/api/content');

export const saveWords = (content: ClassroomContent, basedOn: number) =>
  ask<Saved>('/api/content', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ basedOn, content }) });

/** Sends a picture that has already been made smaller, and gets its address back. */
export const sendPicture = (picture: Blob) =>
  ask<{ file: OwnSymbol }>('/api/pictures', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: picture });
