import { ErrorSummary, NotificationBanner } from 'govuk-frontend';
import type { ClassroomContent } from '../content/check.ts';
import type { Subject } from '../content/draft.ts';
import { CALM_CORNER } from '../content/places.ts';
import { find } from '../ui/dom.ts';

export const nameOf = (content: ClassroomContent, id: Subject) => (id === CALM_CORNER.id ? CALM_CORNER.name : content.places[id].name);

/** The pupils' page that shows it best. */
export const pageOf = (id: Subject) => (id === CALM_CORNER.id ? '#look-classroom' : `#${id}`);

/** Makes an element. Words always go in as text, so nothing a teacher types can become part of the page's code. */
export function make<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className: string, ...inside: (Node | string)[]) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...inside);
  return element;
}

export function makeLink(href: string, text: string, hidden = '') {
  const link = make('a', 'govuk-link', text);
  link.href = href;
  if (hidden) link.append(make('span', 'govuk-visually-hidden', ` ${hidden}`)); // so "Change" five times in a row makes sense
  return link;
}

/** A picture of a photo or video. A video's first picture sits beside it with the same name. */
export function stillOf({ file }: { file: string | null }): string {
  return file?.replace('.mp4', '.jpg') ?? '';
}

export function makeButton(text: string, press: () => unknown, hidden = '') {
  const button = make('button', 'govuk-button govuk-button--secondary', text);
  button.type = 'button';
  if (hidden) button.append(make('span', 'govuk-visually-hidden', ` ${hidden}`));
  button.addEventListener('click', press);
  return button;
}

/** "2 January 2027 at 10:20". */
export const inWords = (savedAt: string) => new Date(savedAt).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' });

/** A message at the top of the page. `more` can be links or buttons, which go underneath. */
export function showBanner(title: string, good: boolean, text: string, ...more: HTMLElement[]) {
  const heading = make('h2', 'govuk-notification-banner__title', title);
  heading.id = 'banner-title';
  const inside = make('div', 'govuk-notification-banner__content', make('p', 'govuk-notification-banner__heading', text));
  if (more.length > 0) inside.append(make('div', 'govuk-button-group', ...more));
  const banner = make(
    'div',
    `govuk-notification-banner${good ? ' govuk-notification-banner--success' : ''}`,
    make('div', 'govuk-notification-banner__header', heading),
    inside,
  );
  banner.setAttribute('role', 'alert');
  banner.setAttribute('aria-labelledby', heading.id);
  find('#message').replaceChildren(banner);
  new NotificationBanner(banner); // moves focus to it, so screen readers read it out
}

/** The red box at the top of the page, with everything there is to fix. */
export function showErrors(items: (Node | string)[]) {
  const inside = make(
    'div',
    '',
    make('h2', 'govuk-error-summary__title', 'There is a problem'),
    make('div', 'govuk-error-summary__body', make('ul', 'govuk-list govuk-error-summary__list', ...items.map((item) => make('li', '', item)))),
  );
  inside.setAttribute('role', 'alert');
  const summary = make('div', 'govuk-error-summary', inside);
  find('#message').replaceChildren(summary);
  new ErrorSummary(summary); // moves focus to it, and makes its links go to the boxes
  if (!document.title.startsWith('Error: ')) document.title = `Error: ${document.title}`;
}
