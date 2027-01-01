import { CRAYONS, PICTURES } from '../content/colouring.ts';
import type { CrayonId } from '../content/colouring.ts';
import { find } from './dom.ts';

const SVG = 'http://www.w3.org/2000/svg';

/** Which crayon each shape was coloured with. Shapes with no colour yet are missing. */
type Colours = Readonly<Record<string, CrayonId>>;

const crayonNamed = (id: CrayonId | undefined) => CRAYONS.find((crayon) => crayon.id === id);

function draw(tag: string, attributes: Record<string, string>): SVGElement {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

/** Sets up colouring in: pick a crayon, then press a shape. There is no wrong colour and no finish. */
export function setUpColouring() {
  const paper = find<HTMLElement>('#colouring-picture');
  const undo = find<HTMLButtonElement>('#colouring-undo');
  const box = find('#crayons');
  let crayon: CrayonId = 'red'; // ready to use, so pressing a shape first still works
  let current = 0;
  // Every step of every picture, so Undo can go back and changing picture never loses anything.
  const steps: Colours[][] = PICTURES.map(() => [{}]);

  for (const { id, name, colour } of CRAYONS) {
    const choice = document.createElement('input');
    choice.type = 'radio';
    choice.name = 'crayon';
    choice.checked = id === crayon;
    choice.addEventListener('change', () => (crayon = id));
    const label = document.createElement('label');
    label.className = 'crayon';
    label.style.setProperty('--crayon', colour);
    const picture = draw('svg', { viewBox: '0 0 26 46', 'aria-hidden': 'true' });
    picture.append(
      draw('path', { d: 'M9 2h8l2 9h4v33H3V11h4z', fill: colour }), // a blunt tip on a fat stick
      draw('path', { d: 'M3 18h20M3 37h20' }), // the paper wrapper
    );
    label.append(choice, picture, name);
    box.append(label);
  }

  /** Waxy streaks for each crayon, so a coloured shape doesn't look like flat paint. */
  const wax = () => {
    const patterns = CRAYONS.map(({ id, colour }) => {
      const pattern = draw('pattern', { id: `wax-${id}`, width: '46', height: '46', patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(28)' });
      pattern.append(
        draw('rect', { width: '46', height: '46', fill: colour }),
        draw('path', { d: 'M5 0V30M14 12V46M23 0V16M23 30V46M31 6V40M40 0V22M40 34V46', stroke: '#fff', 'stroke-width': '1.6', 'stroke-opacity': '0.5' }),
      );
      return pattern;
    });
    const defs = draw('defs', {});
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
    const svg = draw('svg', { viewBox: '0 0 400 300', role: 'group', 'aria-label': name });
    svg.append(wax());
    for (const { id, path } of shapes) {
      const shape = draw('path', { d: path, class: 'shape', role: 'button', tabindex: '0', 'data-shape': id });
      shape.addEventListener('click', () => colourIn(id));
      shape.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault(); // the space bar would scroll
        colourIn(id);
      });
      svg.append(shape);
    }
    svg.append(draw('path', { d: lines, class: 'lines' }));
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
