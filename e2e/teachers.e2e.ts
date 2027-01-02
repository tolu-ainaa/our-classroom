import { mkdtempSync, rmSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp, openClassroom } from '../server/app.ts';
import { loadSite } from '../server/site.ts';
import { expect, test } from './helpers.ts';

// Each test gets a server and a folder of its own, so nothing it publishes can reach another test or a real classroom.
let folder: string;
let server: Server;
let home: string;

test.beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'our-classroom-'));
  server = createApp(loadSite('dist'), openClassroom(folder));
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  home = `http://localhost:${(server.address() as AddressInfo).port}`;
});
test.afterEach(async () => {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
  rmSync(folder, { recursive: true });
});

test('a teacher changes words, previews, publishes and undoes', async ({ page, context }) => {
  const pupil = await context.newPage();
  const pupilSees = async (words: string) => {
    await pupil.goto(`${home}/#pegs`);
    await pupil.reload();
    await expect(pupil.locator('#place-words')).toHaveText(words);
  };

  await page.goto(`${home}/teacher.html`);
  await page.getByRole('link', { name: 'Change My peg' }).tap();
  await page.getByLabel('Words for pupils').fill('Hang your coat here.');
  await page.getByRole('button', { name: 'Preview' }).tap();
  await expect(page.frameLocator('#preview-frame').locator('#place-words')).toHaveText('Hang your coat here.');
  await pupilSees('Coat and bag here.');

  await page.getByRole('button', { name: 'Publish' }).tap();
  await expect(page.getByRole('alert')).toContainText('Published');
  await pupilSees('Hang your coat here.');

  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect(page.getByRole('alert')).toContainText('Put back');
  await pupilSees('Coat and bag here.');
});

test('a teacher takes the calm corner out of the classroom, and "Quiet" still works', async ({ page, context }) => {
  await page.goto(`${home}/teacher.html`);
  await page.getByRole('link', { name: 'Change Calm corner' }).tap();
  await page.getByLabel('No, leave it out').check();
  await page.getByRole('button', { name: 'Preview' }).tap();
  await expect(page.frameLocator('#preview-frame').locator('#stage canvas')).toHaveClass(/shown/, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Publish' }).tap();
  await expect(page.getByRole('alert')).toContainText('"Calm corner"');

  const pupil = await context.newPage();
  const pictures: string[] = [];
  pupil.on('request', (request) => pictures.push(new URL(request.url()).pathname));
  await pupil.goto(home);
  await pupil.waitForLoadState('load');
  expect(pictures).toContain('/pictures/no-calm/classroom.jpg');
  expect(pictures).not.toContain('/pictures/classroom.jpg'); // not even for a moment
  await pupil.getByRole('link', { name: 'Quiet' }).tap();
  await expect(pupil.getByRole('heading', { name: 'Quiet' })).toBeVisible();
  await expect(pupil.getByText('Calm corner')).toBeHidden();
  await pupil.getByRole('link', { name: 'Back' }).tap();
  await expect(pupil.getByRole('heading', { name: 'Our Classroom' })).toBeVisible();

  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect(page.getByRole('alert')).toContainText('Put back');
  await pupil.goto(`${home}/?again#calm`);
  await expect(pupil.getByRole('heading', { name: 'Calm corner' })).toBeVisible();
});

test('a mistake is explained, and leads to the box to fix', async ({ page }) => {
  await page.goto(`${home}/teacher.html?place=table`);
  await page.getByLabel('Name on the button').fill('');
  await page.getByRole('button', { name: 'Preview' }).tap();
  const problems = page.getByRole('alert');
  await expect(problems).toContainText('There is a problem');
  await problems.getByRole('link').tap();
  await expect(page.getByLabel('Name on the button')).toBeFocused();
});
