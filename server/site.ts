import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { withoutCalmCorner } from '../src/content/pictures.ts';
import { SAVED_WORDS_TAG } from './saved-words.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.vtt': 'text/vtt; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
};

type SiteFile = { type: string; body: Buffer; zipped?: Buffer; tag: string };
export type Site = Map<string, SiteFile>;

/**
 * Reads the whole built site into memory. It is only a few megabytes, and it means that
 * no address anybody types can ever reach another file on the computer.
 */
export function loadSite(folder: string): Site {
  const site: Site = new Map();
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name);
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    const body = readFileSync(file);
    const zipped = /^text\/(javascript|css)|svg/.test(type) ? gzipSync(body) : undefined; // the rest are small or already squeezed
    const tag = `"${createHash('sha256').update(body).digest('base64url').slice(0, 20)}"`;
    site.set(file.slice(folder.length).replaceAll('\\', '/'), { type, body, zipped, tag });
  }
  const first = site.get('/index.html');
  if (first) site.set('/', first);
  return site;
}

export function answerSite(site: Site, words: () => string | undefined, request: IncomingMessage, response: ServerResponse): void {
  const path = request.url?.split('?')[0] ?? '/';
  const file = site.get(path);
  if (request.method !== 'GET' && request.method !== 'HEAD') return void response.writeHead(405).end();
  if (!file) return void response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('There is no page here.');

  response.setHeader('Content-Type', file.type);
  response.setHeader('X-Content-Type-Options', 'nosniff');

  if (file.type.startsWith('text/html')) {
    response.setHeader('Cache-Control', 'no-store'); // so a teacher's change shows the next time a page opens
    return void response.end(withWords(file.body.toString('utf8'), words()));
  }

  // Vite puts a code in the name of everything in /assets, which changes when the file does.
  response.setHeader('Cache-Control', path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
  response.setHeader('ETag', file.tag);
  if (request.headers['if-none-match'] === file.tag) return void response.writeHead(304).end();

  if (file.zipped) {
    response.setHeader('Vary', 'Accept-Encoding');
    if (/\bgzip\b/.test(String(request.headers['accept-encoding']))) {
      response.setHeader('Content-Encoding', 'gzip');
      return void response.end(file.zipped);
    }
    return void response.end(file.body);
  }

  // iPhones and iPads only play a video if the server can send it in pieces.
  response.setHeader('Accept-Ranges', 'bytes');
  const range = request.headers.range;
  if (!range) return void response.end(file.body);
  const piece = pieceOf(range, file.body.length);
  if (!piece) return void response.writeHead(416, { 'Content-Range': `bytes */${file.body.length}` }).end();
  const [start, end] = piece;
  response.writeHead(206, { 'Content-Range': `bytes ${start}-${end}/${file.body.length}` });
  response.end(file.body.subarray(start, end + 1));
}

/** The first and last byte that "bytes=0-99", "bytes=100-" or "bytes=-50" asks for, or undefined if there are none. */
export function pieceOf(range: string, size: number): [start: number, end: number] | undefined {
  const [, from = '', to = ''] = /^bytes=(\d*)-(\d*)$/.exec(range) ?? [];
  if (from === '' && to === '') return undefined;
  const start = from === '' ? Math.max(0, size - Number(to)) : Number(from);
  const end = from === '' || to === '' ? size - 1 : Math.min(Number(to), size - 1);
  return start <= end ? [start, end] : undefined;
}

export function withWords(page: string, words: string | undefined): string {
  if (!words) return page;
  // The right picture of the room from the start, so the calm corner never shows for a moment and then goes.
  if (JSON.parse(words).hideCalmCorner) page = withoutCalmCorner(page);
  const { type, id } = SAVED_WORDS_TAG;
  // A function, because "$&" in a teacher's sentence would mean something special in plain text.
  return page.replace('</head>', () => `<script type="${type}" id="${id}">${words}</script></head>`);
}
