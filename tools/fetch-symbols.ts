import { existsSync, writeFileSync } from 'node:fs';
import { SYMBOLS } from '../src/symbols/symbols.ts';

// Downloads any symbol in the list that we don't have yet. To fetch one again, delete its file first.
const PNG_START = '89504e47';

for (const [id, { arasaac }] of Object.entries(SYMBOLS)) {
  const file = new URL(`../public/symbols/${id}.png`, import.meta.url);
  if (existsSync(file)) continue;
  const response = await fetch(`https://static.arasaac.org/pictograms/${arasaac}/${arasaac}_500.png`);
  const picture = Buffer.from(await response.arrayBuffer());
  if (!response.ok || picture.toString('hex', 0, 4) !== PNG_START) {
    throw new Error(`ARASAAC didn't send a picture for "${id}" (number ${arasaac}).`);
  }
  writeFileSync(file, picture);
  console.log(`${id}: ${Math.round(picture.length / 1024)} KB`);
}
