import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { expect, test } from 'vitest';
import { openStore } from '../server/store.ts';
import { savingPlugin } from './saving-plugin.ts';

test('"npm run dev" puts saved words inside the page too', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'our-classroom-'));
  process.env.SAVED_FOLDER = folder;
  const vite = await createServer({ configFile: false, cacheDir: folder, logLevel: 'silent', plugins: [savingPlugin()], server: { middlewareMode: true, ws: false } });
  try {
    const page = () => vite.transformIndexHtml('/', '<html><head></head><body></body></html>');
    expect(await page()).not.toContain('saved-words');

    const content = JSON.parse(readFileSync('content/classroom.json', 'utf8'));
    content.places.table.pupilWords = 'Sit here.';
    openStore(folder, 'content/classroom.json').save(content, 0);
    const words = /<script type="application\/json" id="saved-words">(.*?)<\/script>/.exec(await page())?.[1];
    expect(JSON.parse(words!)).toEqual(content);
  } finally {
    await vite.close();
    delete process.env.SAVED_FOLDER;
    rmSync(folder, { recursive: true });
  }
});
