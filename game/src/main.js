// Lumen Catcher — the loop: a fixed-step simulation, a canvas renderer, and the
// screen-reader status line. The game runs from static files with no network.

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

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot') || '';

const random = createRandom(seed * 7919 + 13);
const world = createWorld(random);
const input = createInput(canvas);
const audio = createAudio();

// Stars for the backdrop, placed once.
const stars = [];
for (let i = 0; i < 90; i++) {
  stars.push({ x: random() * FIELD.width, y: random() * 520, r: 1 + random() * 2, tw: random() });
}

try {
  world.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
} catch {
  world.best = 0;
}

function saveBest() {
  if (world.score > world.best) {
    world.best = world.score;
    try {
      localStorage.setItem(BEST_KEY, String(world.best));
    } catch {
      // Private mode: the best score just lives for this visit.
    }
  }
}

function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const ox = (canvas.width - FIELD.width * scale) / 2;
  const oy = (canvas.height - FIELD.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  input.rect = () => {
    const r = canvas.getBoundingClientRect();
    return { left: r.left, width: r.width };
  };
}
window.addEventListener('resize', fit);
fit();

if (shot) applyShot(world, shot, seed);

let last = performance.now();
let acc = 0;
let paused = false;
let announced = '';

function announce(text) {
  if (text !== announced) {
    announced = text;
    statusEl.textContent = text;
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;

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
    while (acc >= STEP) {
      const beforeScore = world.score;
      const beforeLives = world.lives;
      const beforeWave = world.wave;
      const beforePhase = world.phase;
      update(world, input, STEP);
      acc -= STEP;
      // Sounds for what just happened.
      if (world.score > beforeScore) {
        if (world.score - beforeScore >= 50) audio.star();
        else audio.catch(world.combo);
      }
      if (world.lives < beforeLives) audio.hurt();
      if (world.wave > beforeWave) audio.wave(world.wave);
      if (world.phase === PHASE_OVER && beforePhase !== PHASE_OVER) {
        saveBest();
        audio.over();
      }
    }
  }

  draw(ctx, world, stars);
  if (world.phase === PHASE_PLAY) {
    announce(`Score ${world.score}, wave ${world.wave}, ${world.lives} lives, combo ${world.combo}.`);
  } else if (world.phase === PHASE_OVER) {
    announce(`Game over. Final score ${world.score}. Press space to play again.`);
  } else {
    announce('Lumen Catcher. Press space to play.');
  }
}
requestAnimationFrame(frame);
