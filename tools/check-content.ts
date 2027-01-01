import { readFileSync } from 'node:fs';
import { parseContent } from '../src/content/check.ts';

const file = new URL('../content/classroom.json', import.meta.url);
try {
  parseContent(readFileSync(file, 'utf8'));
  console.log('The words are all fine.');
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
