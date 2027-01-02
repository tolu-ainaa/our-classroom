import { expect, test as base } from '@playwright/test';
import type { Page } from '@playwright/test';

/** Every page for pupils, by the end of its address. The empty one is the first page. */
export const PUPIL_PAGES = [
  '', '#settings',
  '#look-classroom', '#look-sensory', '#walk-classroom',
  '#pegs', '#table', '#toilet', '#sensory-room', '#bubble-tube',
  '#pegs-photo', '#sensory-room-video',
  '#calm',
  '#art', '#drawings', '#colouring', '#draw', '#my-picture',
  '#sports', '#playing', '#bounce', '#basketball', '#match',
] as const;

/** Fails a test if the page has an error, even if everything looks right. */
export const test = base.extend<{ noErrors: void }>({
  noErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Waits until the room, or its still picture, is on screen. */
export const roomIsShown = (page: Page) => expect(page.locator('#stage canvas')).toHaveClass(/shown/, { timeout: 15_000 });
