import { find } from './dom.ts';

/** Sets up a pop-up of pictures to look through, one at a time. Its parts are named after `id`. */
export function setUpPictureViewer(id: string, popUp: HTMLElement, pictures: readonly { url: string; name: string }[]) {
  const picture = find<HTMLImageElement>(`#${id}`);
  let shown = 0;
  const show = (index: number) => {
    shown = (index + pictures.length) % pictures.length; // after the last comes the first again
    const { url, name } = pictures[shown]!;
    picture.src = url;
    find(`#${id}-name`).textContent = name;
    find(`#${id}-count`).textContent = `${shown + 1} of ${pictures.length}`;
  };
  find(`#${id}-before`).addEventListener('click', () => show(shown - 1));
  find(`#${id}-next`).addEventListener('click', () => show(shown + 1));
  window.addEventListener('keydown', ({ key }) => {
    if (popUp.hidden) return;
    if (key === 'ArrowLeft') show(shown - 1);
    if (key === 'ArrowRight') show(shown + 1);
  });
  return { start: () => show(0) };
}
