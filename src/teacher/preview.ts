import { clearDraft, PREVIEW, readDraft } from '../content/draft.ts';
import type { PlaceId } from '../content/places.ts';
import { find } from '../ui/dom.ts';
import { showErrors } from './parts.ts';
import { saveWords } from './saving.ts';

/** Shows the real pupils' page with the draft in it, before anybody else can see it. */
export function openPreview(id: PlaceId) {
  const draft = readDraft();
  const form = `/teacher.html?place=${id}`;
  if (draft?.place !== id) return location.replace(form); // it has been published or cancelled

  const { name } = draft.content.places[id];
  let leaving = false;
  document.title = `${name} – Preview – Our Classroom`;
  find('#preview-name').textContent = name;
  find<HTMLIFrameElement>('#preview-frame').src = `/${PREVIEW}#${id}`;
  find('#preview').hidden = false;

  window.addEventListener('beforeunload', (event) => {
    if (!leaving) event.preventDefault();
  });
  const keep = find<HTMLAnchorElement>('#keep-editing');
  keep.href = form;
  keep.addEventListener('click', () => (leaving = true));

  find('#publish').addEventListener('click', async () => {
    if (leaving) return; // pressed twice
    leaving = true;
    const answer = await saveWords(draft.content, draft.basedOn);
    if ('message' in answer) {
      leaving = false;
      return showErrors(answer.problems?.map(({ message }) => message) ?? [`${answer.message}${answer.outOfDate ? ' Your words are safe. Press Keep editing, then Preview again.' : ''}`]);
    }
    clearDraft();
    location.replace(`/teacher.html?published=${id}`); // so that Back doesn't lead to a preview that has gone
  });
}
