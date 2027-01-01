import type { Plugin } from 'vite';
import { answerApi } from '../server/api.ts';
import { isForApi, openSavedWords } from '../server/app.ts';
import { SAVED_WORDS_TAG, savedWords } from '../server/saved-words.ts';

/** Gives "npm run dev" the same saving and saved words as the real server. */
export function savingPlugin(): Plugin {
  const store = openSavedWords();
  return {
    name: 'save-classroom-words',
    apply: 'serve', // a build always holds the first words, and the server adds the saved ones
    configureServer({ middlewares }) {
      middlewares.use((request, response, next) => {
        if (isForApi(request.url)) void answerApi(store, request, response);
        else next();
      });
    },
    transformIndexHtml() {
      const words = savedWords(store);
      return words ? [{ tag: 'script', attrs: SAVED_WORDS_TAG, children: words, injectTo: 'head' }] : [];
    },
  };
}
