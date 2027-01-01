/**
 * The words to show under a place's name, without saying the name twice.
 * "Bubble tube" + "Bubble tube. Press the button." leaves "Press the button."
 */
export function wordsAfterName(name: string, words: string): string {
  const start = `${name}.`.toLowerCase();
  const text = words.trim();
  return text.toLowerCase().startsWith(start) ? text.slice(start.length).trim() : text;
}
