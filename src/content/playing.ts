import type { SymbolId } from '../symbols/symbols.ts';

/** Pictures of play in the sports corner. They are ARASAAC symbols, never photos of pupils. */
export const PLAYING: readonly { symbol: SymbolId; name: string }[] = [
  { symbol: 'play', name: 'Throw and catch' },
  { symbol: 'football', name: 'Kick the ball' },
  { symbol: 'bounce', name: 'Bounce the ball' },
];
