import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Store } from './store.ts';

const MOST_BYTES = 100_000; // all the words at their longest are about 5,000

/**
 * True only for somebody at the computer running the server.
 * The address must be this computer, and the page asking must be our own, so that
 * another website open on this computer can't make changes either.
 */
export function isThisComputer({ socket, headers }: Pick<IncomingMessage, 'headers'> & { socket: { remoteAddress?: string } }): boolean {
  const { host = '', origin } = headers;
  return (
    /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(socket.remoteAddress ?? '') &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) &&
    (origin === undefined || origin === `http://${host}`) &&
    headers['x-forwarded-for'] === undefined // passed on from somewhere else
  );
}

/**
 * What the teacher's page talks to:
 *   GET  /api/content      the newest words, and their version number
 *   PUT  /api/content      saves { basedOn, content } as a new version
 *   GET  /api/versions     the number and date of every version, newest first
 *   GET  /api/versions/3   the words in version 3
 * Older versions may hold something that was taken out for a good reason, so all of it is for this computer only.
 */
export async function answerApi(store: Store, request: IncomingMessage, response: ServerResponse): Promise<void> {
  const reply = (status: number, body: object) => {
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(body));
  };
  if (!isThisComputer(request)) {
    return reply(403, { message: 'The words can only be changed on the computer that runs Our Classroom.' });
  }

  const path = request.url?.split('?')[0];
  const { method } = request;
  try {
    if (path === '/api/content' && method === 'GET') return reply(200, store.latest());
    if (path === '/api/content' && method === 'PUT') return await save(store, request, reply);
    if (path === '/api/versions' && method === 'GET') return reply(200, { versions: store.list() });
    const number = /^\/api\/versions\/(\d+)$/.exec(path ?? '')?.[1];
    const version = method === 'GET' && number ? store.read(Number(number)) : undefined;
    return version ? reply(200, version) : reply(404, { message: 'There is nothing here.' });
  } catch (error) {
    console.error(error);
    const message = method === 'PUT' ? "Your change couldn't be saved. The words pupils see are still the same. Try again." : "The words couldn't be read. Try again.";
    return reply(500, { message });
  }
}

async function save(store: Store, request: IncomingMessage, reply: (status: number, body: object) => void) {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of request) {
    size += part.length;
    if (size <= MOST_BYTES) parts.push(part); // the rest is read and thrown away, so the answer still gets back
  }
  if (size > MOST_BYTES) return reply(413, { message: 'That is too much to save at once.' });

  let sent: { basedOn?: unknown; content?: unknown } | null;
  try {
    sent = JSON.parse(Buffer.concat(parts).toString('utf8'));
  } catch {
    return reply(400, { message: "Your change didn't arrive properly. Try again." });
  }

  const result = store.save(sent?.content, sent?.basedOn);
  if ('saved' in result) return reply(200, result.saved);
  if (result.refused === 'mistakes') return reply(422, { message: 'Nothing was saved. There is something to fix first.', problems: result.problems });
  return reply(409, { message: 'Nothing was saved. Somebody else has changed the words since you opened this page. Copy what you typed, then refresh the page.' });
}
