/**
 * The symbols a teacher can choose from. `arasaac` is the picture's number on arasaac.org,
 * and the picture itself is public/symbols/<id>.png.
 * After adding one here, run `npm run symbols` to download it.
 */
export const SYMBOLS = {
  coat: { label: 'Coat', arasaac: 27978 },
  bag: { label: 'Bag', arasaac: 2475 },
  table: { label: 'Table', arasaac: 3129 },
  toilet: { label: 'Toilet', arasaac: 2430 },
  'changing-table': { label: 'Changing table', arasaac: 39560 },
  'wash-hands': { label: 'Wash hands', arasaac: 8975 },
  'sensory-room': { label: 'Sensory room', arasaac: 8218 },
  'bubble-tube': { label: 'Bubble tube', arasaac: 8082 },
  bubbles: { label: 'Bubbles', arasaac: 6945 },
  lights: { label: 'Lights', arasaac: 24559 },
  mat: { label: 'Mat', arasaac: 2346 },
  calm: { label: 'Calm', arasaac: 37828 },
  'ear-defenders': { label: 'Ear defenders', arasaac: 36357 },
  break: { label: 'Break', arasaac: 27339 },
  stop: { label: 'Stop', arasaac: 7196 },
  wait: { label: 'Wait', arasaac: 36914 },
  help: { label: 'Help', arasaac: 32648 },
  yes: { label: 'Yes', arasaac: 5584 },
  no: { label: 'No', arasaac: 5526 },
  finished: { label: 'Finished', arasaac: 28429 },
  look: { label: 'Look', arasaac: 2474 },
  walk: { label: 'Walk', arasaac: 6044 },
  listen: { label: 'Listen', arasaac: 2381 },
  press: { label: 'Press', arasaac: 7222 },
  draw: { label: 'Draw', arasaac: 8088 },
  colour: { label: 'Colour', arasaac: 2348 },
  crayons: { label: 'Crayons', arasaac: 4951 },
  book: { label: 'Book', arasaac: 25191 },
  read: { label: 'Read', arasaac: 28643 },
  play: { label: 'Play', arasaac: 2439 },
  ball: { label: 'Ball', arasaac: 3241 },
  bounce: { label: 'Bounce', arasaac: 5929 },
  football: { label: 'Football', arasaac: 7137 },
  basketball: { label: 'Basketball', arasaac: 4918 },
  classroom: { label: 'Classroom', arasaac: 9814 },
  teacher: { label: 'Teacher', arasaac: 2457 },
  lunch: { label: 'Lunch', arasaac: 4611 },
  bus: { label: 'Bus', arasaac: 32370 },
  home: { label: 'Home', arasaac: 6964 },
  happy: { label: 'Happy', arasaac: 3245 },
  sad: { label: 'Sad', arasaac: 2606 },
} as const satisfies Record<string, { label: string; arasaac: number }>;

export type SymbolId = keyof typeof SYMBOLS;

export const isSymbolId = (id: string): id is SymbolId => Object.hasOwn(SYMBOLS, id);

/** A symbol a teacher has added: the address of its picture. */
export type OwnSymbol = `/media/${string}`;

export const isOwnSymbol = (symbol: string): symbol is OwnSymbol => /^\/media\/[\w-]+\.jpg$/.test(symbol);

export const symbolUrl = (symbol: SymbolId | OwnSymbol) => (isOwnSymbol(symbol) ? symbol : `/symbols/${symbol}.png`);
