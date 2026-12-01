// Entry point for Lumen Catcher: wiring, fixed-step loop, and sounds.
import { FIELD, STEP, BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE } from './input.js';
import { createWorld, startGame, update, PHASE_START, PHASE_PLAY, PHASE_OVER } from './world.js';
import { draw } from './render.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

// Seed and scene come from the URL so screenshots stay reproducible.
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot');

const random = createRandom(seed * 7919 + 13);
const world = createWorld(random);
const input = createInput(canvas);
const audio = createAudio();

// One fixed set of background stars for the whole session.
const stars = [];
for (let i = 0; i < 90; i++) {
  stars.push({
    x: random.next() * 1280,
    y: random.next() * 520,
    r: 1 + random.next() * 2,
    tw: random.next(),
  });
}

// Load the saved best score, tolerating a missing or blocked storage.
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY)) || 0;
} catch (err) {
  best = 0;
}
world.best = best;

function saveBest() {
  if (world.score <= world.best) return;
  world.best = world.score;
  try {
    window.localStorage.setItem(BEST_KEY, String(world.best));
  } catch (err) {
    // Storage unavailable; the in-memory best still shows this session.
  }
}

// Fit the 1280x720 field into the window, letterboxed and centred.
function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = window.innerWidth;
  const ch = window.innerHeight;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const offsetX = (canvas.width - FIELD.width * scale) / 2;
  const offsetY = (canvas.height - FIELD.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  input.rect = () => ({ left: offsetX / dpr, width: (FIELD.width * scale) / dpr });
}
window.addEventListener('resize', fit);
fit();

// Screenshot scenes (start / play / end) are staged before the first frame.
if (shot) {
  applyShot(world, shot, seed);
}

// ---- main loop -------------------------------------------------------------

let paused = false;
let last = performance.now();
let accumulator = 0;
let lastStatus = '';

function statusText() {
  if (world.phase === PHASE_PLAY) {
    return `Score ${world.score}, wave ${world.wave}, ${world.lives} lives, combo ${world.combo}.`;
  }
  if (world.phase === PHASE_OVER) {
    return `Game over. Final score ${world.score}. Press space to play again.`;
  }
  return 'Lumen Catcher. Press space to play.';
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.25);
  last = now;

  const actions = input.takeActions();
  if (actions & ACTION_PAUSE) paused = !paused;
  if (actions & ACTION_CONFIRM) {
    audio.unlock();
    if (world.phase === PHASE_START || world.phase === PHASE_OVER) {
      if (world.phase === PHASE_OVER) saveBest();
      startGame(world);
      paused = false;
    }
  }

  if (!paused) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const beforeScore = world.score;
      const beforeLives = world.lives;
      const beforeWave = world.wave;
      const beforePhase = world.phase;
      update(world, input, STEP);
      const gained = world.score - beforeScore;
      if (gained >= 50) audio.star();
      else if (gained > 0) audio.catch(world.combo);
      if (world.lives < beforeLives) audio.hurt();
      if (world.wave > beforeWave) audio.wave(world.wave);
      if (beforePhase !== PHASE_OVER && world.phase === PHASE_OVER) {
        saveBest();
        audio.over();
      }
    }
  }

  draw(ctx, world, stars);

  const text = statusText();
  if (text !== lastStatus) {
    statusEl.textContent = text;
    lastStatus = text;
  }
}

requestAnimationFrame(frame);
