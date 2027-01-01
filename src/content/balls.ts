/** Balls to bounce. Each is drawn from back to front, in a box from -50 to 50 each way. */
export const BALLS = [
  {
    id: 'basketball',
    name: 'Basketball',
    colour: '#f08a3c',
    parts: [{ path: 'M0-48V48M-48 0H48M-34-34C-12-14-12 14-34 34M34-34C12-14 12 14 34 34', colour: 'none' }],
  },
  {
    id: 'beach-ball',
    name: 'Beach ball',
    colour: '#ffffff',
    parts: [
      { path: 'M0-8C-4-24-16-38-28-39A48 48 0 0 1 12-46C14-32 10-18 0-8Z', colour: '#e5484d' },
      { path: 'M0-8C14-16 32-14 47-8A48 48 0 0 1 35 33C28 14 16 0 0-8Z', colour: '#fbd02d' },
      { path: 'M0-8C6 10 4 30-4 48A48 48 0 0 1-40 27C-28 20-12 8 0-8Z', colour: '#3b7fdb' },
    ],
  },
  {
    id: 'football',
    name: 'Football',
    colour: '#ffffff',
    parts: [
      { path: 'M0-17L16-5L10 14H-10L-16-5Z', colour: '#2b2745' },
      { path: 'M0-17V-32M16-5L31-11M10 14L19 27M-10 14L-19 27M-16-5L-31-11', colour: 'none' },
      { path: 'M-14-46L0-32L14-46A48 48 0 0 0-14-46ZM47-10L31-11L33-35A48 48 0 0 1 47-10ZM30 37L19 27L39 28ZM-30 37L-19 27L-39 28ZM-47-10L-31-11L-33-35A48 48 0 0 0-47-10Z', colour: '#2b2745' },
    ],
  },
] as const;
