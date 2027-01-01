import type { Plugin } from 'vite';
import { parseContent } from '../src/content/check.ts';

/** Checks the words whenever Vite reads them, so a mistake shows on screen and stops a build. */
export function contentPlugin(): Plugin {
  return {
    name: 'check-classroom-content',
    enforce: 'pre', // before Vite's own, less friendly, JSON errors
    transform(text, id) {
      if (id.split('?')[0]?.endsWith('/content/classroom.json')) parseContent(text);
      return null; // the file itself isn't changed
    },
  };
}
