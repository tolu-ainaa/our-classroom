/** The crayons. Every one has its name written on it, so nobody has to tell colours apart by eye. */
export const CRAYONS = [
  { id: 'red', name: 'Red', colour: '#e5484d' },
  { id: 'orange', name: 'Orange', colour: '#f58a2c' },
  { id: 'yellow', name: 'Yellow', colour: '#fbd02d' },
  { id: 'green', name: 'Green', colour: '#3fa45f' },
  { id: 'blue', name: 'Blue', colour: '#3b7fdb' },
  { id: 'purple', name: 'Purple', colour: '#8a5cc4' },
  { id: 'pink', name: 'Pink', colour: '#f291b8' },
  { id: 'brown', name: 'Brown', colour: '#9a623a' },
  { id: 'black', name: 'Black', colour: '#3a3a42' },
  { id: 'white', name: 'White', colour: '#ffffff' },
] as const;

export type CrayonId = (typeof CRAYONS)[number]['id'];

type Shape = { id: string; name: string; path: string };

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;

const EVERYWHERE = 'M0 0H400V300H0Z';

/**
 * Pictures to colour in, each 400 wide and 300 high. Shapes are listed from back to front, and
 * are big enough to press on a small phone. `lines` are drawn on top and can't be coloured.
 */
export const PICTURES: readonly { id: string; name: string; shapes: readonly Shape[]; lines: string }[] = [
  {
    id: 'fish',
    name: 'A fish',
    shapes: [
      { id: 'sea', name: 'Sea', path: EVERYWHERE },
      { id: 'tail', name: 'Tail', path: 'M290 168L378 96V240Z' },
      { id: 'fin', name: 'Fin', path: 'M112 125Q190 -50 290 125Z' },
      { id: 'body', name: 'Body', path: 'M60 173a125 80 0 1 1 250 0a125 80 0 1 1 -250 0Z' },
      { id: 'head', name: 'Head', path: 'M130 101Q158 173 130 245A125 80 0 0 1 130 101Z' },
      { id: 'stripe', name: 'Stripe', path: 'M190 93Q218 173 190 253Q220 253 245 243Q274 173 245 103Q220 93 190 93Z' },
      { id: 'bubble', name: 'Bubble', path: circle(45, 50, 32) },
    ],
    lines: 'M102 150a7 7 0 1 1 0.1 0M72 200Q92 214 108 202',
  },
  {
    id: 'house',
    name: 'A house',
    shapes: [
      { id: 'sky', name: 'Sky', path: EVERYWHERE },
      { id: 'grass', name: 'Grass', path: 'M-9 240Q100 222 200 238T409 234V309H-9Z' },
      { id: 'sun', name: 'Sun', path: circle(348, 52, 36) },
      { id: 'trunk', name: 'Tree trunk', path: 'M311 185H365V266H311Z' },
      { id: 'leaves', name: 'Leaves', path: circle(338, 148, 46) },
      { id: 'wall', name: 'Wall', path: 'M90 130H270V256H90Z' },
      { id: 'roof', name: 'Roof', path: 'M66 132L180 30L294 132Z' },
      { id: 'door', name: 'Door', path: 'M148 172H212V256H148Z' },
    ],
    lines: 'M198 216v1',
  },
  {
    id: 'butterfly',
    name: 'A butterfly',
    shapes: [
      { id: 'sky', name: 'Sky', path: EVERYWHERE },
      { id: 'top-left', name: 'Top wing, left', path: 'M190 145C160 30 45 10 28 85C18 145 100 165 190 152Z' },
      { id: 'top-right', name: 'Top wing, right', path: 'M210 145C240 30 355 10 372 85C382 145 300 165 210 152Z' },
      { id: 'bottom-left', name: 'Bottom wing, left', path: 'M190 155C110 160 52 195 74 245C100 295 182 250 192 175Z' },
      { id: 'bottom-right', name: 'Bottom wing, right', path: 'M210 155C290 160 348 195 326 245C300 295 218 250 208 175Z' },
      { id: 'spot-left', name: 'Spot, left', path: circle(95, 92, 32) },
      { id: 'spot-right', name: 'Spot, right', path: circle(305, 92, 32) },
      { id: 'body', name: 'Body', path: 'M176 155a24 78 0 1 1 48 0a24 78 0 1 1 -48 0Z' },
    ],
    lines: 'M192 80Q180 40 158 32M208 80Q220 40 242 32M192 108v1M208 108v1',
  },
];
