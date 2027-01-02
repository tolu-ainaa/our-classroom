import { clearDraft, PREVIEW, readDraft, saveDraft, type Draft, type Subject } from '../content/draft.ts';
import { find } from '../ui/dom.ts';
import { nameOf, pageOf, showErrors } from './parts.ts';
import { saveWords, type Refused } from './saving.ts';

/** Keeps the draft in this tab and opens its preview. Gives what went wrong, if it can't. */
export function goToPreview(draft: Draft): Refused | undefined {
  try {
    saveDraft(draft);
  } catch {
    return { message: "The preview can't open, because this browser is set to store nothing. Turn on site data for this page, then try again." };
  }
  location.assign(`/teacher.html?preview=${draft.place}`);
  return undefined;
}

/** Shows the real pupils' page with the draft in it, before anybody else can see it. */
export function openPreview(id: Subject) {
  const draft = readDraft();
  const form = `/teacher.html?place=${id}`;
  if (draft?.place !== id) return location.replace(form); // it has been published or cancelled

  const name = nameOf(draft.content, id);
  let leaving = false;
  document.title = `${name} – Preview – Our Classroom`;
  find('#preview-name').textContent = name;
  find<HTMLIFrameElement>('#preview-frame').src = `/${PREVIEW}${pageOf(id)}`;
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
