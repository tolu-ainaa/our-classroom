import type { ClassroomContent, Problem } from '../content/check.ts';

/** What the server sends back: server/api.ts has the other half. */
export type Saved = { number: number; savedAt: string | null; content: ClassroomContent };
export type Refused = { message: string; problems?: Problem[] };

const NO_ANSWER = "Our Classroom isn't answering. Check that it is still running on this computer, then try again.";

async function ask(options?: RequestInit): Promise<Saved | Refused> {
  try {
    const answer = await fetch('/api/content', options);
    return (await answer.json()) as Saved | Refused;
  } catch {
    return { message: NO_ANSWER }; // it has stopped, or this copy has no server behind it
  }
}

export const loadWords = () => ask();

export const saveWords = (content: ClassroomContent, basedOn: number) =>
  ask({ method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ basedOn, content }) });
