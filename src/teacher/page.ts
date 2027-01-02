import { PLACES } from '../content/places.ts';
import { find } from '../ui/dom.ts';
import { openForm } from './form.ts';
import { openList } from './list.ts';
import { openPreview } from './preview.ts';
import { loadWords } from './saving.ts';
import { openVersions } from './versions.ts';

/**
 * /teacher.html lists the five places, ?place=pegs is the form for one, ?preview=pegs shows a draft before
 * anybody else sees it, and ?versions lists the older versions. They are separate page loads, so Back and
 * the browser's own "Leave this page?" question just work.
 */
const address = new URLSearchParams(location.search);
const placeIn = (name: string) => PLACES.find(({ id }) => id === address.get(name))?.id;

document.body.classList.add('govuk-frontend-supported'); // the Design System's code looks for this

const opened = await loadWords();
if ('message' in opened) {
  find('#closed-why').textContent = opened.message;
  find('#closed').hidden = false;
} else {
  const place = placeIn('place');
  const preview = placeIn('preview');
  if (place) openForm(opened, place);
  else if (preview) openPreview(preview);
  else if (address.has('versions')) void openVersions(opened);
  else openList(opened, address);
}
