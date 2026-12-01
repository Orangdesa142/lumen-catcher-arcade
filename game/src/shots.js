// Adegan deterministik untuk screenshot: layar awal, permainan
// berjalan, dan game over. Posisi benda ditulis tetap di sini
// supaya ketiga gambar selalu sama setiap kali diambil.

import { WIDTH, MOTE_RADIUS, WISP_RADIUS, STAR_RADIUS, CATCH_Y } from './config.js';
import { PHASE_START, PHASE_PLAY, PHASE_OVER, startGame } from './world.js';
import { createRandom } from './random.js';

const RADIUS_BY_KIND = {
  mote: MOTE_RADIUS,
  wisp: WISP_RADIUS,
  star: STAR_RADIUS,
};

// Kosongkan pool, lalu letakkan benda-benda yang diminta
// pada slot pertama secara berurutan.
function placeFalls(world, items, vy, wobble, phaseStep, spin) {
  for (const fall of world.falls) fall.active = false;
  items.forEach(([kind, x, y], index) => {
    const slot = world.falls[index];
    if (!slot) return;
    slot.active = true;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.vy = vy;
    slot.r = RADIUS_BY_KIND[kind];
    slot.wobble = wobble;
    slot.phase = phaseStep * index;
    slot.spin = spin;
  });
}

function clearMessage(world) {
  world.message = '';
  world.messageTime = 0;
}

// Susun satu adegan screenshot pada dunia yang diberikan.
// `seed` (bila diisi) mengatur ulang RNG dunia agar deterministik.
export function applyShot(world, shot, seed) {
  if (seed !== undefined && seed !== null) {
    world.random = createRandom(seed);
  }

  if (shot === 'start') {
    world.phase = PHASE_START;
    world.time = 1.2;
    world.best = 1240;
    world.score = 0;
    world.wave = 1;
    world.waveTime = 0;
    world.lives = 3;
    world.player.x = WIDTH / 2;
    world.player.y = CATCH_Y;
    placeFalls(
      world,
      [
        ['mote', 240, 180],
        ['mote', 420, 120],
        ['mote', 860, 200],
        ['mote', 1020, 260],
        ['wisp', 640, 150],
      ],
      120,
      20,
      1,
      0,
    );
    return world;
  }

  if (shot === 'play') {
    startGame(world);
    world.time = 26;
    world.waveTime = 26;
    world.wave = 2;
    world.score = 1240;
    world.lives = 2;
    world.combo = 7;
    world.bestCombo = 9;
    world.caught = 48;
    clearMessage(world);
    world.player.x = 600;
    placeFalls(
      world,
      [
        ['mote', 180, 140],
        ['mote', 320, 260],
        ['wisp', 480, 120],
        ['mote', 560, 340],
        ['star', 700, 90],
        ['mote', 820, 220],
        ['wisp', 960, 160],
        ['mote', 1080, 300],
        ['mote', 1180, 120],
        ['wisp', 240, 420],
      ],
      200,
      24,
      0.7,
      0.4,
    );
    return world;
  }

  if (shot === 'end') {
    startGame(world);
    world.phase = PHASE_OVER;
    world.time = 2;
    world.score = 1890;
    world.best = 1890;
    world.wave = 4;
    world.lives = 0;
    world.combo = 0;
    world.bestCombo = 12;
    world.caught = 87;
    clearMessage(world);
    return world;
  }

  throw new Error(`Unknown shot: ${shot}`);
}

export default applyShot;
