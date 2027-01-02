/** How a helper has set up this device. */
export type Settings = {
  oneSwitch: boolean;
  /** How long each choice stays lit. */
  seconds: number;
  /** The key the switch sends, as browsers name it. */
  key: string;
  /** Holding the switch down goes straight to the calm corner. */
  holdForQuiet: boolean;
  symbolsOnly: boolean;
  lessMovement: boolean;
};

export const DEFAULTS: Settings = { oneSwitch: false, seconds: 2, key: ' ', holdForQuiet: true, symbolsOnly: false, lessMovement: false };

/** The speeds to pick from. Some pupils need a long time to press. */
export const SECONDS: readonly number[] = [1, 2, 3, 5, 8];

// Tab and Escape are how keyboards get around, and the others do nothing alone.
const NOT_A_SWITCH = ['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Dead', 'Process', 'Unidentified'];

/** One name for each key, so Caps Lock makes no difference. */
export const plainKey = (key: string) => (key.length === 1 ? key.toLowerCase() : key);

export const canBeSwitch = (key: string) => key !== '' && !NOT_A_SWITCH.includes(key);

/** A key's name in words: "Space", "Arrow left" or "A". */
export function keyName(key: string): string {
  if (key === ' ') return 'Space';
  if (key.length === 1) return key.toUpperCase();
  return key.replace(/([a-z])([A-Z])/g, (_, end: string, start: string) => `${end} ${start.toLowerCase()}`);
}

/** Reads saved settings. Anything missing or damaged goes back to how it starts. */
export function readSettings(saved: string | null): Settings {
  let found: Partial<Record<keyof Settings, unknown>>;
  try {
    found = Object(JSON.parse(saved ?? '{}'));
  } catch {
    return { ...DEFAULTS };
  }
  const { oneSwitch, seconds, key, holdForQuiet, symbolsOnly, lessMovement } = found;
  return {
    oneSwitch: oneSwitch === true,
    seconds: SECONDS.find((choice) => choice === seconds) ?? DEFAULTS.seconds,
    key: typeof key === 'string' && canBeSwitch(key) ? plainKey(key) : DEFAULTS.key,
    holdForQuiet: holdForQuiet !== false,
    symbolsOnly: symbolsOnly === true,
    lessMovement: lessMovement === true,
  };
}
