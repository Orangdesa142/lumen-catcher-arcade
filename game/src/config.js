// Lumen Catcher — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 672 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 30,
  speed: 620,
  invulnerable: 1.6,
  catchY: 600,
};

export const LIVES = 3;

/** Light motes: the good things. Caught for points; a streak builds the combo. */
export const MOTE = {
  radius: 14,
  speed: 200,
  speedPerWave: 26,
  speedJitter: 70,
  interval: 0.85,
  intervalScale: 0.9,
  minInterval: 0.3,
  points: 10,
};

/** Shadow wisps: the bad things. Touching one costs a life and resets the combo. */
export const WISP = {
  radius: 18,
  speed: 230,
  speedPerWave: 30,
  speedJitter: 80,
  interval: 2.2,
  intervalScale: 0.88,
  minInterval: 0.7,
};

/** A rare bright star, worth five motes and a full combo step. */
export const STAR = {
  radius: 20,
  speed: 170,
  interval: 9,
  intervalJitter: 4,
  points: 50,
};

/** Seconds of play per wave, and the last wave: speeds and spawn rates stop growing there. */
export const WAVE = { seconds: 18, max: 12 };

/** How many falling things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 72;

export const PALETTE = {
  backdrop: '#0b0e1e',
  skyTop: '#141a3a',
  skyBottom: '#0b0e1e',
  ground: '#1c2340',
  lantern: '#ffd76a',
  lanternGlow: '#ffb52e',
  mote: '#ffe27a',
  moteCore: '#fff7c0',
  wisp: '#8b5cf6',
  wispCore: '#4c1d95',
  star: '#7df9ff',
  panel: '#171d33',
  text: '#f4f1e6',
  muted: '#8b93b8',
  heart: '#ff5d73',
  combo: '#ffb52e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lumen-catcher.best';
