import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { isThisComputer } from './api.ts';
import { createApp } from './app.ts';
import { loadSite, pieceOf, withWords } from './site.ts';
import { openStore } from './store.ts';

const folder = mkdtempSync(join(tmpdir(), 'our-classroom-'));
const dist = join(folder, 'dist');
let server: ReturnType<typeof createApp>;
let home: string;

beforeAll(async () => {
  mkdirSync(join(dist, 'assets'), { recursive: true });
  writeFileSync(join(dist, 'index.html'), '<head></head><body>Hello</body>');
  writeFileSync(join(dist, 'assets', 'a.js'), 'let a = 1;');
  writeFileSync(join(dist, 'tour.mp4'), '0123456789');
  server = createApp(loadSite(dist), openStore(join(folder, 'saved'), 'content/classroom.json'));
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  home = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise((done) => server.close(done));
  rmSync(folder, { recursive: true });
});

const firstWords = () => JSON.parse(readFileSync('content/classroom.json', 'utf8'));
const put = (body: string, headers: Record<string, string> = {}) => fetch(`${home}/api/content`, { method: 'PUT', body, headers });

test('a change is saved and arrives inside the page', async () => {
  expect(await (await fetch(home)).text()).not.toContain('saved-words');

  const content = firstWords();
  content.places.table.pupilWords = 'Sit </script> here $& now.';
  const reply = await put(JSON.stringify({ basedOn: 0, content }));
  expect(reply.status).toBe(200);
  expect(await reply.json()).toMatchObject({ number: 1 });

  const page = await (await fetch(home)).text();
  const words = /<script type="application\/json" id="saved-words">(.*?)<\/script><\/head>/.exec(page)?.[1];
  expect(JSON.parse(words!)).toEqual(content);
});

test('older versions can be listed and read', async () => {
  const { versions } = await (await fetch(`${home}/api/versions`)).json();
  expect(versions.map(({ number }: { number: number }) => number)).toEqual([1, 0]);
  expect((await (await fetch(`${home}/api/versions/0`)).json()).content).toEqual(firstWords());
  expect((await fetch(`${home}/api/versions/9`)).status).toBe(404);
});

test('mistakes, old versions and nonsense are refused, each with a reason', async () => {
  const content = firstWords();
  expect((await put(JSON.stringify({ basedOn: 0, content }))).status).toBe(409);
  content.places.pegs.name = '';
  const reply = await put(JSON.stringify({ basedOn: 1, content }));
  expect(reply.status).toBe(422);
  expect((await reply.json()).problems).toEqual([{ place: 'pegs', field: 'name', message: 'This is empty. Add some words.' }]);
  expect((await put('{')).status).toBe(400);
  expect((await put('null')).status).toBe(422);
  expect((await put('x'.repeat(100_001))).status).toBe(413);
  expect((await (await fetch(`${home}/api/content`)).json()).number).toBe(1);
});

test('another website open on this computer cannot save', async () => {
  const reply = await put(JSON.stringify({ basedOn: 1, content: firstWords() }), { Origin: 'https://example.com' });
  expect(reply.status).toBe(403);
});

test.each([
  ['this computer', '127.0.0.1', { host: 'localhost:5185', origin: 'http://localhost:5185' }, true],
  ['this computer, the newer way', '::1', { host: '[::1]:5185' }, true],
  ['a phone on the Wi-Fi', '192.168.1.20', { host: '192.168.1.5:5185' }, false],
  ['a phone that says it is this computer', '192.168.1.20', { host: 'localhost:5185' }, false],
  ['a website that points its name at this computer', '127.0.0.1', { host: 'example.com:5185', origin: 'http://example.com:5185' }, false],
  ['another app on this computer', '127.0.0.1', { host: 'localhost:5185', origin: 'http://localhost:3000' }, false],
  ['somebody passed on by another server', '127.0.0.1', { host: 'localhost:5185', 'x-forwarded-for': '8.8.8.8' }, false],
])('who can edit: %s', (_who, remoteAddress, headers, allowed) => {
  expect(isThisComputer({ socket: { remoteAddress }, headers })).toBe(allowed);
});

test('no address reaches a file outside the site', async () => {
  // fetch tidies "../" away, so this asks in a plainer way.
  const status = await new Promise((done) => request(`${home}`, { path: '/../saved/0001.json' }, (reply) => done(reply.resume().statusCode)).end());
  expect(status).toBe(404);
});

test('a video is sent in pieces, which iPhones and iPads need', async () => {
  const reply = await fetch(`${home}/tour.mp4`, { headers: { Range: 'bytes=2-4' } });
  expect([reply.status, reply.headers.get('content-range'), await reply.text()]).toEqual([206, 'bytes 2-4/10', '234']);
});

test.each([
  ['bytes=0-', [0, 9]],
  ['bytes=-3', [7, 9]],
  ['bytes=5-99', [5, 9]],
  ['bytes=10-', undefined],
  ['bytes=-', undefined],
  ['pages=1-2', undefined],
])('the piece %s of 10 bytes', (range, piece) => {
  expect(pieceOf(range, 10)).toEqual(piece);
});

test('code is squeezed, and a file that has not changed is not sent again', async () => {
  const reply = await fetch(`${home}/assets/a.js`);
  expect(reply.headers.get('content-encoding')).toBe('gzip');
  expect(await reply.text()).toBe('let a = 1;');
  const again = await fetch(`${home}/assets/a.js`, { headers: { 'If-None-Match': reply.headers.get('etag')! } });
  expect(again.status).toBe(304);
});

test('a page without saved words is left alone', () => {
  expect(withWords('<head></head>', undefined)).toBe('<head></head>');
});
