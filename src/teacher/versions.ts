import { find } from '../ui/dom.ts';
import { inWords, make, makeButton, showErrors } from './parts.ts';
import { loadVersion, loadVersions, saveWords, type Line, type Saved } from './saving.ts';

const MOST = 30; // and the first words, which are always offered

let working = false;

/**
 * Publishes an older version again, as a new one. Nothing is ever lost, so this can be undone too.
 * `now` is the version on screen. If somebody has changed it since, the server says no.
 */
async function putBack(number: number, now: number) {
  if (working) return; // pressed twice
  working = true;
  const older = await loadVersion(number);
  const answer = 'message' in older ? older : await saveWords(older.content, now);
  working = false;
  if (!('message' in answer)) return location.assign('/teacher.html?back');
  showErrors([answer.problems ? "That version can't be put back. A picture in it isn't on this computer any more." : `${answer.message}${answer.outOfDate ? ' Refresh the page to see it.' : ''}`]);
}

/** Undo: the newest version older than the one on screen. */
export async function putBackTheOneBefore(now: number) {
  const answer = await loadVersions();
  if ('message' in answer) return showErrors([answer.message]);
  const before = answer.versions.find(({ number }) => number < now);
  if (before) await putBack(before.number, now);
}

/** What was different, in words. */
function describe({ savedAt, changed }: Line): string {
  if (savedAt === null) return 'The words and pictures this classroom started with.';
  return changed.length > 0 ? `Changed: ${changed.join(', ')}.` : 'Nothing was different.';
}

export async function openVersions({ number: now }: Saved) {
  document.title = 'Older versions – Our Classroom';
  find('#back').hidden = false;
  find('#versions').hidden = false;
  const answer = await loadVersions();
  if ('message' in answer) return showErrors([answer.message]);

  const { versions } = answer;
  const shown = versions.filter(({ savedAt }, place) => place < MOST || savedAt === null);
  find('#version-list').append(
    ...shown.map((line) => {
      const when = line.savedAt ? inWords(line.savedAt) : 'The start';
      const action = line.number === now ? make('strong', '', 'Pupils see this now') : makeButton('Put back', () => putBack(line.number, now), `the version from ${when}`);
      return make(
        'div',
        'govuk-summary-list__row',
        make('dt', 'govuk-summary-list__key', when),
        make('dd', 'govuk-summary-list__value', describe(line)),
        make('dd', 'govuk-summary-list__actions', action),
      );
    }),
  );
}
