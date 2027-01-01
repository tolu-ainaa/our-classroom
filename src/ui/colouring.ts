import { CRAYONS, PICTURES } from '../content/colouring.ts';
import type { CrayonId } from '../content/colouring.ts';
import { FIRST_CRAYON, fillCrayons } from './crayons.ts';
import { find } from './dom.ts';
import { svgPart } from './svg.ts';

/** Which crayon each shape was coloured with. Shapes with no colour yet are missing. */
type Colours = Readonly<Record<string, CrayonId>>;

const crayonNamed = (id: CrayonId | undefined) => CRAYONS.find((crayon) => crayon.id === id);

/** Sets up colouring in: pick a crayon, then press a shape. There is no wrong colour and no finish. */
export function setUpColouring() {
  const paper = find<HTMLElement>('#colouring-picture');
  const undo = find<HTMLButtonElement>('#colouring-undo');
  let crayon = FIRST_CRAYON;
  let current = 0;
  // Every step of every picture, so Undo can go back and changing picture never loses anything.
  const steps: Colours[][] = PICTURES.map(() => [{}]);

  fillCrayons(find('#crayons'), 'crayon', (picked) => (crayon = picked));

  /** Waxy streaks for each crayon, so a coloured shape doesn't look like flat paint. */
  const wax = () => {
    const patterns = CRAYONS.map(({ id, colour }) => {
      const pattern = svgPart('pattern', { id: `wax-${id}`, width: '46', height: '46', patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(28)' });
      pattern.append(
        svgPart('rect', { width: '46', height: '46', fill: colour }),
        svgPart('path', { d: 'M5 0V30M14 12V46M23 0V16M23 30V46M31 6V40M40 0V22M40 34V46', stroke: '#fff', 'stroke-width': '1.6', 'stroke-opacity': '0.5' }),
      );
      return pattern;
    });
    const defs = svgPart('defs', {});
    defs.append(...patterns);
    return defs;
  };

  const coloursNow = () => steps[current]!.at(-1)!;

  const paint = () => {
    const { shapes } = PICTURES[current]!;
    for (const { id, name } of shapes) {
      const shape = paper.querySelector(`[data-shape="${id}"]`)!;
      const used = crayonNamed(coloursNow()[id]);
      shape.setAttribute('fill', used ? `url(#wax-${used.id})` : '#fff');
      shape.setAttribute('aria-label', used ? `${name}, ${used.name.toLowerCase()}` : name);
    }
    undo.disabled = steps[current]!.length === 1;
  };

  const colourIn = (id: string) => {
    if (coloursNow()[id] === crayon) return; // nothing would change, so Undo has nothing extra to undo
    steps[current]!.push({ ...coloursNow(), [id]: crayon });
    paint();
  };

  const openPicture = (index: number) => {
    current = index % PICTURES.length;
    const { name, shapes, lines } = PICTURES[current]!;
    find('#colouring-name').textContent = name;
    const svg = svgPart('svg', { viewBox: '0 0 400 300', role: 'group', 'aria-label': name });
    svg.append(wax());
    for (const { id, path } of shapes) {
      const shape = svgPart('path', { d: path, class: 'shape', role: 'button', tabindex: '0', 'data-shape': id });
      shape.addEventListener('click', () => colourIn(id));
      shape.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault(); // the space bar would scroll
        colourIn(id);
      });
      svg.append(shape);
    }
    const rings = [1, 2].map(() => svgPart('path', { d: '', class: 'ring' })); // shows the keyboard's or the switch's place
    const moveRing = ({ target }: Event) => {
      for (const ring of rings) ring.setAttribute('d', (target as Element).getAttribute('d') ?? '');
    };
    svg.addEventListener('focusin', moveRing);
    svg.addEventListener('lit', moveRing); // from one-switch.ts
    svg.append(svgPart('path', { d: lines, class: 'lines' }), ...rings);
    paper.replaceChildren(svg);
    paint();
  };

  undo.addEventListener('click', () => {
    steps[current]!.pop();
    paint();
    // A button that can't be pressed loses the keyboard's place, so move on to the next one.
    if (undo.disabled) find('#colouring-next').focus({ preventScroll: true });
  });
  find('#colouring-next').addEventListener('click', () => openPicture(current + 1));
  openPicture(0);
}
