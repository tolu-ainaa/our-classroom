const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;

const PETALS = [0, 1, 2, 3, 4].map((i) => {
  const turn = (i * 2 * Math.PI) / 5 - Math.PI / 2;
  return circle(Math.round(50 + 24 * Math.cos(turn)), Math.round(50 + 24 * Math.sin(turn)), 17);
});

/** Stamps for building a picture. Each is drawn from back to front in a box 100 wide and 100 high. */
export const STAMPS = [
  { id: 'star', name: 'Star', parts: [{ path: 'M50 8L62 37L93 39L69 59L77 90L50 73L23 90L31 59L7 39L38 37Z', colour: '#fbd02d' }] },
  { id: 'heart', name: 'Heart', parts: [{ path: 'M50 88C10 58 6 38 12 26C20 10 42 12 50 30C58 12 80 10 88 26C94 38 90 58 50 88Z', colour: '#e5484d' }] },
  {
    id: 'flower',
    name: 'Flower',
    parts: [...PETALS.map((path) => ({ path, colour: '#f291b8' })), { path: circle(50, 50, 14), colour: '#fbd02d' }],
  },
  {
    id: 'sun',
    name: 'Sun',
    parts: [
      { path: 'M50 4L59 22L76 11L77 30L96 30L85 47L97 62L78 65L77 86L60 77L50 96L40 77L23 86L22 65L3 62L15 47L4 30L23 30L24 11L41 22Z', colour: '#f58a2c' },
      { path: circle(50, 49, 23), colour: '#fbd02d' },
    ],
  },
  { id: 'cloud', name: 'Cloud', parts: [{ path: 'M24 76C4 76 2 50 22 48C22 26 50 20 58 38C76 30 90 46 82 56C98 60 94 76 80 76Z', colour: '#a9d3f5' }] },
  {
    id: 'tree',
    name: 'Tree',
    parts: [
      { path: 'M42 60H58V95H42Z', colour: '#9a623a' },
      { path: circle(50, 37, 32), colour: '#3fa45f' },
    ],
  },
  {
    id: 'house',
    name: 'House',
    parts: [
      { path: 'M18 46H82V92H18Z', colour: '#fbd02d' },
      { path: 'M6 48L50 8L94 48Z', colour: '#e5484d' },
      { path: 'M41 62H59V92H41Z', colour: '#3b7fdb' },
    ],
  },
  {
    id: 'fish',
    name: 'Fish',
    parts: [
      { path: 'M66 50L95 28V72Z', colour: '#f58a2c' },
      { path: 'M6 50C18 20 58 20 74 50C58 80 18 80 6 50Z', colour: '#3b7fdb' },
      { path: circle(26, 45, 4), colour: '#ffffff' },
    ],
  },
  {
    id: 'boat',
    name: 'Boat',
    parts: [
      { path: 'M46 8H53V66H46Z', colour: '#9a623a' },
      { path: 'M55 12L88 56H55Z', colour: '#ffffff' },
      { path: 'M8 64H92L76 90H24Z', colour: '#e5484d' },
    ],
  },
  {
    id: 'balloon',
    name: 'Balloon',
    parts: [
      { path: 'M49 70H51L54 97H51Z', colour: '#2b2745' },
      { path: 'M50 74C22 62 18 6 50 6C82 6 78 62 50 74Z', colour: '#8a5cc4' },
    ],
  },
] as const satisfies readonly { id: string; name: string; parts: readonly { path: string; colour: string }[] }[];

export type StampId = (typeof STAMPS)[number]['id'];
