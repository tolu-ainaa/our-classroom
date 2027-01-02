import { readDraft } from '../content/draft.ts';
import { CALM_CORNER } from '../content/places.ts';
import { find } from '../ui/dom.ts';
import { showErrors } from './parts.ts';
import { goToPreview } from './preview.ts';
import type { Saved } from './saving.ts';
import { withCalmCorner } from './words-form.ts';

/** The question about the calm corner. Coming back from the preview carries on with the same answer. */
export function openCalmForm({ content, number }: Saved) {
  const draft = readDraft();
  const start = draft?.place === CALM_CORNER.id ? draft.content : content;
  const form = find<HTMLFormElement>('#calm-form');
  const no = find<HTMLInputElement>('#calm-no');
  find<HTMLInputElement>('#calm-yes').checked = !start.hideCalmCorner;
  no.checked = start.hideCalmCorner === true;
  document.title = `${CALM_CORNER.name} – Change the classroom – Our Classroom`;
  find('#back').hidden = false;
  form.hidden = false;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (no.checked === (content.hideCalmCorner === true)) return location.assign(`/teacher.html?same=${CALM_CORNER.id}`);
    const refused = goToPreview({ place: CALM_CORNER.id, basedOn: number, content: withCalmCorner(content, !no.checked) });
    if (refused) showErrors([refused.message]);
  });
}
