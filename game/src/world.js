// Lumen Catcher — the world: one lantern spirit, falling light motes to catch,
// shadow wisps to dodge, and a rare bright star. A catch scores and builds the
// combo; a wisp costs a life and resets it. Waves get faster and busier.

import { FIELD, PLAYER, LIVES, MOTE, WISP, STAR, WAVE, POOL_SIZE } from './config.js';

export const PHASE_START = 'start';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';

export function createWorld(random) {
  const world = {
    phase: PHASE_START,
    time: 0,
    wave: 1,
    waveTime: 0,
    score: 0,
    best: 0,
    lives: LIVES,
    combo: 0,
    bestCombo: 0,
    caught: 0,
    missed: 0,
    player: { x: FIELD.width / 2, y: PLAYER.catchY, vx: 0, invulnerable: 0, tilt: 0 },
    falls: [],
    bursts: [],
    shake: 0,
    flash: 0,
    moteTimer: 0.6,
    wispTimer: 2.0,
    starTimer: 7,
    message: '',
    messageTime: 0,
  };
  for (let i = 0; i < POOL_SIZE; i++) {
    world.falls.push({ active: false, kind: 'mote', x: 0, y: 0, vy: 0, r: 0, wobble: 0, phase: 0, spin: 0 });
  }
  world.random = random;
  return world;
}

export function startGame(world) {
  world.phase = PHASE_PLAY;
  world.time = 0;
  world.wave = 1;
  world.waveTime = 0;
  world.score = 0;
  world.lives = LIVES;
  world.combo = 0;
  world.bestCombo = 0;
  world.caught = 0;
  world.missed = 0;
  world.player.x = FIELD.width / 2;
  world.player.invulnerable = 0;
  world.player.tilt = 0;
  for (const f of world.falls) f.active = false;
  world.bursts.length = 0;
  world.moteTimer = 0.5;
  world.wispTimer = 1.8;
  world.starTimer = 6;
  world.message = 'Wave 1 — catch the light!';
  world.messageTime = 2;
}

function spawn(world, kind) {
  const r = world.random;
  for (const f of world.falls) {
    if (f.active) continue;
    const wave = Math.min(world.wave, WAVE.max);
    f.active = true;
    f.kind = kind;
    f.x = 40 + r() * (FIELD.width - 80);
    f.y = -30;
    f.wobble = 20 + r() * 50;
    f.phase = r() * Math.PI * 2;
    f.spin = (r() - 0.5) * 2;
    if (kind === 'mote') {
      f.r = MOTE.radius;
      f.vy = MOTE.speed + MOTE.speedPerWave * (wave - 1) + (r() - 0.5) * MOTE.speedJitter;
    } else if (kind === 'wisp') {
      f.r = WISP.radius;
      f.vy = WISP.speed + WISP.speedPerWave * (wave - 1) + (r() - 0.5) * WISP.speedJitter;
    } else {
      f.r = STAR.radius;
      f.vy = STAR.speed;
    }
    return;
  }
}

function burst(world, x, y, colour, count) {
  for (let i = 0; i < count; i++) {
    const a = world.random() * Math.PI * 2;
    const sp = 60 + world.random() * 180;
    world.bursts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.5 + world.random() * 0.3, max: 0.8, colour, r: 2 + world.random() * 3 });
  }
}

function hurt(world) {
  world.lives -= 1;
  world.combo = 0;
  world.player.invulnerable = PLAYER.invulnerable;
  world.shake = 10;
  world.flash = 0.35;
  burst(world, world.player.x, world.player.y, '#8b5cf6', 18);
  if (world.lives <= 0) {
    world.phase = PHASE_OVER;
    world.message = '';
  } else {
    world.message = 'Ouch! A wisp got you.';
    world.messageTime = 1.4;
  }
}

export function update(world, input, dt) {
  if (world.phase !== PHASE_PLAY) return;
  const p = world.player;
  const r = world.random;
  world.time += dt;
  world.waveTime += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
  if (world.messageTime > 0) world.messageTime -= dt;
  if (p.invulnerable > 0) p.invulnerable -= dt;

  // Wave clock: a new wave every WAVE.seconds, faster and busier each time.
  const wave = Math.min(1 + Math.floor(world.waveTime / WAVE.seconds), WAVE.max);
  if (wave !== world.wave) {
    world.wave = wave;
    world.message = `Wave ${wave} — faster now!`;
    world.messageTime = 1.8;
  }

  // Steering: keys, or the pointer when it is held down.
  const dir = input.direction();
  const px = input.pointer();
  if (px !== null) {
    const rect = input.rect ? input.rect() : { left: 0, width: 1 };
    const target = ((px - rect.left) / Math.max(1, rect.width)) * FIELD.width;
    const dx = target - p.x;
    p.vx = Math.max(-PLAYER.speed, Math.min(PLAYER.speed, dx * 10));
    p.x += p.vx * dt;
  } else {
    p.vx = dir * PLAYER.speed;
    p.x += p.vx * dt;
  }
  p.x = Math.max(PLAYER.radius, Math.min(FIELD.width - PLAYER.radius, p.x));
  p.tilt = p.vx / PLAYER.speed;

  // Spawning, faster as waves climb.
  const w = Math.min(world.wave, WAVE.max);
  world.moteTimer -= dt;
  if (world.moteTimer <= 0) {
    spawn(world, 'mote');
    const interval = Math.max(MOTE.minInterval, MOTE.interval * Math.pow(MOTE.intervalScale, w - 1));
    world.moteTimer = interval * (0.7 + r() * 0.6);
  }
  world.wispTimer -= dt;
  if (world.wispTimer <= 0) {
    spawn(world, 'wisp');
    const interval = Math.max(WISP.minInterval, WISP.interval * Math.pow(WISP.intervalScale, w - 1));
    world.wispTimer = interval * (0.7 + r() * 0.6);
  }
  world.starTimer -= dt;
  if (world.starTimer <= 0) {
    spawn(world, 'star');
    world.starTimer = STAR.interval + r() * STAR.intervalJitter;
  }

  // Falling things: wobble down, catch or miss at the lantern's height.
  for (const f of world.falls) {
    if (!f.active) continue;
    f.phase += dt * 3;
    f.y += f.vy * dt;
    f.x += Math.sin(f.phase) * f.wobble * dt;
    if (f.y > FIELD.height + 40) {
      f.active = false;
      if (f.kind === 'mote') {
        world.missed += 1;
        world.combo = 0;
      }
      continue;
    }
    const dx = f.x - p.x;
    const dy = f.y - p.y;
    const reach = f.r + PLAYER.radius * 0.85;
    if (dx * dx + dy * dy < reach * reach) {
      f.active = false;
      if (f.kind === 'mote') {
        world.combo += 1;
        world.bestCombo = Math.max(world.bestCombo, world.combo);
        const mult = 1 + Math.min(world.combo - 1, 9) * 0.1;
        const gained = Math.round(MOTE.points * mult);
        world.score += gained;
        world.caught += 1;
        burst(world, f.x, f.y, '#ffe27a', 10);
      } else if (f.kind === 'star') {
        world.combo += 1;
        world.bestCombo = Math.max(world.bestCombo, world.combo);
        world.score += STAR.points;
        world.caught += 1;
        burst(world, f.x, f.y, '#7df9ff', 16);
        world.message = 'Bright star! +50';
        world.messageTime = 1.2;
      } else if (p.invulnerable <= 0) {
        hurt(world);
      }
    }
  }

  // Sparks fade.
  for (let i = world.bursts.length - 1; i >= 0; i--) {
    const b = world.bursts[i];
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 260 * dt;
    if (b.life <= 0) world.bursts.splice(i, 1);
  }
}
