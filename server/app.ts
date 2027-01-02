import { existsSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { picturesIn } from '../src/content/check.ts';
import { answerApi, isThisComputer } from './api.ts';
import { answerPicture, isForPictures, openPictures } from './pictures.ts';
import { savedWords } from './saved-words.ts';
import { answerSite, type Site } from './site.ts';
import { openStore } from './store.ts';

const inProject = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

export type Classroom = ReturnType<typeof openClassroom>;

/** Everything teachers save: the words, and their pictures. It stays out of Git, because it belongs to one school. */
export function openClassroom(folder = process.env.SAVED_FOLDER ?? inProject('saved')) {
  const pictures = openPictures(folder);
  const isThere = (address: string) => pictures.read(address) !== undefined || existsSync(join(inProject('public'), address));
  const store = openStore(folder, inProject('content/classroom.json'), isThere);
  pictures.tidy();

  return {
    store,
    /** Answers anything to do with saving, and gives false for everything else. */
    answer(request: IncomingMessage, response: ServerResponse): boolean {
      const path = request.url?.split('?')[0] ?? '';
      if (path.startsWith('/api/')) {
        void answerApi(store, pictures, request, response);
        return true;
      }
      if (!isForPictures(path)) return false;
      const allowed = isThisComputer(request) || picturesIn(store.latest().content).some(({ file }) => file === path);
      answerPicture(pictures.read(path), allowed, request, response);
      return true;
    },
  };
}

export const createApp = (site: Site, classroom: Classroom) =>
  createServer((request, response) => {
    if (!classroom.answer(request, response)) answerSite(site, () => savedWords(classroom.store), request, response);
  });
