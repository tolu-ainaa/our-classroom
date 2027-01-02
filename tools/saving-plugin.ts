import type { Plugin } from 'vite';
import { openClassroom } from '../server/app.ts';
import { SAVED_WORDS_TAG, savedWords } from '../server/saved-words.ts';

/** Gives "npm run dev" the same saving and saved words as the real server. */
export function savingPlugin(): Plugin {
  const classroom = openClassroom();
  return {
    name: 'save-classroom-words',
    apply: 'serve', // a build always holds the first words, and the server adds the saved ones
    configureServer({ middlewares }) {
      middlewares.use((request, response, next) => {
        if (!classroom.answer(request, response)) next();
      });
    },
    transformIndexHtml() {
      const words = savedWords(classroom.store);
      return words ? [{ tag: 'script', attrs: SAVED_WORDS_TAG, children: words, injectTo: 'head' }] : [];
    },
  };
}
