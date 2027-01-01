import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { answerApi } from './api.ts';
import { savedWords } from './saved-words.ts';
import { answerSite, type Site } from './site.ts';
import { openStore, type Store } from './store.ts';

/** Saved versions stay out of Git, because they belong to one school. Tests use a folder of their own. */
export const openSavedWords = () =>
  openStore(
    process.env.SAVED_FOLDER ?? fileURLToPath(new URL('../saved', import.meta.url)),
    fileURLToPath(new URL('../content/classroom.json', import.meta.url)),
  );

export const isForApi = (url = '') => url.startsWith('/api/');

export const createApp = (site: Site, store: Store) =>
  createServer((request, response) => {
    if (isForApi(request.url)) void answerApi(store, request, response);
    else answerSite(site, () => savedWords(store), request, response);
  });
