import type { Store } from './store.ts';

/**
 * The saved words, ready to go inside a page, or undefined if nobody has saved any yet.
 * They travel inside the page so that nothing extra has to load before pupils see them.
 */
export function savedWords(store: Store): string | undefined {
  const { number, content } = store.latest();
  // "<" is written another way so that no sentence can close the script tag and become part of the page.
  return number === 0 ? undefined : JSON.stringify(content).replaceAll('<', '\\u003c');
}

export const SAVED_WORDS_TAG = { type: 'application/json', id: 'saved-words' };
