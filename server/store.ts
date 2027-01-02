import { closeSync, fsyncSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { checkContent, parseContent, picturesIn, type ClassroomContent, type Problem } from '../src/content/check.ts';
import { CALM_CORNER, PLACES } from '../src/content/places.ts';

/** One saved set of words. Number 0 is the words that came with the project, which have no date. */
export type Version = { number: number; savedAt: string | null; content: ClassroomContent };

export type SaveResult =
  | { saved: Version }
  | { refused: 'mistakes'; problems: Problem[] }
  | { refused: 'out-of-date' };

export type Store = ReturnType<typeof openStore>;

/**
 * Keeps every version of the words, each in its own file: 0001.json, 0002.json and so on.
 * A saved file is never changed or deleted. The newest one is what pupils see.
 * `isThere` says whether a photo, video or teacher's own symbol is really on this computer.
 */
export function openStore(folder: string, firstWords: string, isThere: (picture: string) => boolean = () => true, warn: (message: string) => void = console.warn) {
  const warned = new Set<number>();

  /** The number of every file, newest first, including any that turn out to be damaged. */
  function numbers(): number[] {
    let names: string[];
    try {
      names = readdirSync(folder);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []; // nothing saved yet
      throw error;
    }
    return names.flatMap((name) => /^(\d+)\.json$/.exec(name)?.[1] ?? []).map(Number).sort((a, b) => b - a);
  }

  const fileFor = (number: number) => join(folder, `${String(number).padStart(4, '0')}.json`);

  /** One version, or undefined if it doesn't exist or is damaged. */
  function read(number: number): Version | undefined {
    if (number === 0) return { number, savedAt: null, content: parseContent(readFileSync(firstWords, 'utf8')) };
    try {
      const { savedAt, content } = JSON.parse(readFileSync(fileFor(number), 'utf8'));
      if (typeof savedAt === 'string' && checkContent(content).length === 0) return { number, savedAt, content };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    }
    if (!warned.has(number)) warn(`${fileFor(number)} is damaged, so it was left out.`);
    warned.add(number);
    return undefined;
  }

  /** The newest version that can be read. A damaged file means going back one, not a broken page. */
  function latest(): Version {
    for (const number of numbers()) {
      const version = read(number);
      if (version) return version;
    }
    return read(0)!;
  }

  /** Every version, newest first, with the names of what was different from the version before it. */
  function list(): { number: number; savedAt: string | null; changed: string[] }[] {
    const versions = [...numbers(), 0].flatMap((number) => read(number) ?? []);
    return versions.map(({ number, savedAt, content }, place) => {
      const before = versions[place + 1]?.content;
      if (!before) return { number, savedAt, changed: [] };
      const changed = PLACES.filter(({ id }) => !isDeepStrictEqual(content.places[id], before.places[id])).map(({ id }) => content.places[id].name);
      if (content.hideCalmCorner !== before.hideCalmCorner) changed.push(CALM_CORNER.name);
      return { number, savedAt, changed };
    });
  }

  /** `basedOn` is the version somebody was editing, so that two people can't undo each other's work by accident. */
  function save(content: unknown, basedOn: unknown): SaveResult {
    const problems = checkContent(content);
    if (problems.length > 0) return { refused: 'mistakes', problems };

    const gone = picturesIn(content as ClassroomContent).filter(({ file }) => !isThere(file));
    if (gone.length > 0) {
      const message = "This picture isn't on this computer any more. Choose it again.";
      return { refused: 'mistakes', problems: gone.map(({ place, field }) => ({ place, field, message })) };
    }

    const now = latest();
    const { version, places, hideCalmCorner } = content as ClassroomContent; // anything else that was sent is dropped
    const words: ClassroomContent = { version, places, ...(hideCalmCorner && { hideCalmCorner }) };
    if (isDeepStrictEqual(words, now.content)) return { saved: now }; // such as Publish pressed twice
    if (basedOn !== now.number) return { refused: 'out-of-date' };

    const saved = { number: (numbers()[0] ?? 0) + 1, savedAt: new Date().toISOString(), content: words };
    write(fileFor(saved.number), { savedAt: saved.savedAt, content: words });
    return { saved };
  }

  /** Writes to a spare file first, then renames it. A power cut can't leave half a version behind. */
  function write(file: string, value: unknown) {
    mkdirSync(folder, { recursive: true });
    const spare = `${file}.part`;
    const handle = openSync(spare, 'w');
    try {
      writeFileSync(handle, `${JSON.stringify(value, null, 2)}\n`);
      fsyncSync(handle); // really on the disk, not only waiting to be
    } finally {
      closeSync(handle);
    }
    renameSync(spare, file);
  }

  return { latest, list, read, save };
}
