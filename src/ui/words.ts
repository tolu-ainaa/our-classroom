/** What "Hear it" says: the name, then anything else there is to say. */
export function wordsToSay(name: string, words: string): string {
  return `${name}. ${wordsAfterName(name, words)}`.trim();
}

/**
 * The words to show under a place's name, without saying the name twice.
 * "Bubble tube" + "Bubble tube. Press the button." leaves "Press the button."
 */
export function wordsAfterName(name: string, words: string): string {
  const start = `${name}.`.toLowerCase();
  const text = words.trim();
  return text.toLowerCase().startsWith(start) ? text.slice(start.length).trim() : text;
}

/** Names with a long word are shown a little smaller where there is less room, so that the word stays whole. */
export const hasLongWord = (name: string) => name.split(/\s+/).some((word) => word.length > 7);
