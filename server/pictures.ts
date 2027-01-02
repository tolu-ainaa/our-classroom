import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';

export type Pictures = ReturnType<typeof openPictures>;

const LARGEST_SIDE = 2000; // the teacher's page sends 1200 at most
const A_DAY = 24 * 60 * 60 * 1000;
const ADDRESS = /^\/media\/([0-9a-f]{24}\.jpg)$/;

/**
 * The same JPEG with everything but the picture taken out: where and when it was taken, the kind of phone,
 * hidden small copies, and anything added after the end. Gives undefined if it isn't a JPEG we can use.
 * The teacher's page has already done this by redrawing the picture. This makes sure, whoever sent it.
 */
export function cleanJpeg(file: Buffer): Buffer | undefined {
  if (file.length < 4 || file.readUInt16BE(0) !== 0xffd8) return undefined;
  const kept = [file.subarray(0, 2)];
  let at = 2;
  let sized = false;
  let drawn = false;

  // A JPEG is a list of parts. Each starts with FF and a number for its kind, then how long it is.
  while (at + 4 <= file.length) {
    if (file[at] !== 0xff) return undefined;
    const kind = file[at + 1]!;
    const length = file.readUInt16BE(at + 2);
    let end = at + 2 + length;
    if (length < 2 || end > file.length) return undefined;

    if (kind === 0xc0 || kind === 0xc1 || kind === 0xc2) {
      if (length < 8) return undefined;
      const [height, width] = [file.readUInt16BE(at + 5), file.readUInt16BE(at + 7)];
      if (!height || !width || Math.max(height, width) > LARGEST_SIDE) return undefined;
      sized = true;
    }
    if (kind === 0xda) {
      // The picture itself has no length, so look for the next part. FF00 and FFD0 to FFD7 are inside it.
      while (end + 1 < file.length && (file[end] !== 0xff || file[end + 1] === 0 || (file[end + 1]! & 0xf8) === 0xd0)) end++;
      drawn = true;
    }
    const isNote = (kind >= 0xe0 && kind <= 0xef) || kind === 0xfe;
    const isPlainHeader = (kind === 0xe0 && length === 16) || (kind === 0xee && length === 14); // colours may need these two
    if (!isNote || isPlainHeader) kept.push(file.subarray(at, end));
    at = end;
    if (drawn && sized && file[at] === 0xff && file[at + 1] === 0xd9) return Buffer.concat([...kept, file.subarray(at, at + 2)]);
  }
  return undefined; // it stopped before the end
}

/** Keeps the pictures teachers add, in a folder beside the saved words. */
export function openPictures(savedFolder: string) {
  const folder = join(savedFolder, 'pictures');

  /** Keeps a picture and gives its address, or undefined if it isn't one we can use. */
  function add(file: Buffer): string | undefined {
    const clean = cleanJpeg(file);
    if (!clean) return undefined;
    // Named after what is in it, so the same picture is only kept once.
    const name = `${createHash('sha256').update(clean).digest('hex').slice(0, 24)}.jpg`;
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, `${name}.part`), clean);
    renameSync(join(folder, `${name}.part`), join(folder, name));
    return `/media/${name}`;
  }

  /** The picture at an address, or undefined. Only names we give can match, so no other file can be reached. */
  function read(address: string): Buffer | undefined {
    const name = ADDRESS.exec(address)?.[1];
    if (!name) return undefined;
    try {
      return readFileSync(join(folder, name));
    } catch {
      return undefined;
    }
  }

  /**
   * Deletes pictures that were sent but never saved, once they are a day old.
   * It looks at the saved files as plain text, so that even a damaged one protects its pictures.
   */
  function tidy(now = Date.now()) {
    try {
      const names = readdirSync(folder);
      const saved = readdirSync(savedFolder).filter((name) => name.endsWith('.json')).map((name) => readFileSync(join(savedFolder, name), 'utf8'));
      for (const name of names) {
        const file = join(folder, name);
        if (!saved.some((text) => text.includes(name)) && now - statSync(file).mtimeMs > A_DAY) unlinkSync(file);
      }
    } catch {
      // Nothing is saved yet, or a file can't be read. Then it's safer to delete nothing.
    }
  }

  return { add, read, tidy };
}

/**
 * Sends a teacher's picture. Anybody can have the ones pupils see now. Others may have been taken out
 * for a good reason, such as a family asking, so only the teacher's own computer can have those.
 */
export function answerPicture(picture: Buffer | undefined, allowed: boolean, { method, headers }: IncomingMessage, response: ServerResponse): void {
  if (method !== 'GET' && method !== 'HEAD') return void response.writeHead(405).end();
  if (!picture || !allowed) return void response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('There is no picture here.');
  const tag = `"${picture.length}"`; // the address changes when the picture does
  response.setHeader('Cache-Control', 'no-cache'); // so that a picture taken away isn't shown from a phone's memory
  response.setHeader('ETag', tag);
  if (headers['if-none-match'] === tag) return void response.writeHead(304).end();
  response.writeHead(200, { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff' });
  response.end(picture);
}
export const isForPictures = (url = '') => ADDRESS.test(url.split('?')[0]!);
