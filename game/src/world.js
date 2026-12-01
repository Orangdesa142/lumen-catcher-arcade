// Simulasi inti Lumen Catcher: gerak pemain, spawn benda jatuh,
// tabrakan tangkap, combo, nyawa, dan gelombang (wave).
// File ini murni logika — tidak menggambar dan tidak memutar suara.

import {
  WIDTH,
  HEIGHT,
  GROUND_Y,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  PLAYER_INVULNERABLE,
  CATCH_Y,
  START_LIVES,
  MOTE_RADIUS,
  MOTE_BASE_SPEED,
  MOTE_SPEED_PER_WAVE,
  MOTE_VALUE,
  WISP_RADIUS,
  WISP_BASE_SPEED,
  WISP_SPEED_PER_WAVE,
  STAR_RADIUS,
  STAR_SPEED,
  STAR_VALUE,
  WAVE_DURATION,
  MAX_WAVE,
  POOL_SIZE,
  BEST_KEY,
  moteInterval,
  wispInterval,
} from './config.js';

// ---- Fase permainan ----
export const PHASE_START = 'start';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';
export const PHASES = {
  start: PHASE_START,
  play: PHASE_PLAY,
  over: PHASE_OVER,
};

const GRAVITY = 260;
const COMBO_CAP = 9;

// Baca skor terbaik yang tersimpan, tanpa gagal bila storage tak ada.
function loadBest() {
  try {
    if (typeof localStorage === 'undefined') return 0;
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Penyimpanan gagal: skor terbaik tetap hidup selama sesi ini.
  }
}

// Satu slot pool benda jatuh yang kosong.
function emptyFall() {
  return {
    active: false,
    kind: 'mote',
    x: 0,
    y: 0,
    vy: 0,
    r: MOTE_RADIUS,
    wobble: 0,
    phase: 0,
    spin: 0,
  };
}

// Satu partikel ledakan.
function makeBurst(x, y, color, random) {
  const angle = random() * Math.PI * 2;
  const speed = 60 + random() * 180;
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed - 60,
    life: 0.45 + random() * 0.35,
    max: 0.8,
    color,
    size: 2 + random() * 3,
  };
}

function burst(world, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    world.bursts.push(makeBurst(x, y, color, world.random));
  }
}

// Buat dunia baru. `random` adalah fungsi penghasil angka [0, 1)
// (misalnya dari random.js); bila tidak diberi, pakai Math.random.
export function createWorld(random) {
  const rng = typeof random === 'function' ? random : Math.random;
  const falls = [];
  for (let i = 0; i < POOL_SIZE; i += 1) falls.push(emptyFall());

  return {
    phase: PHASE_START,
    time: 0,
    wave: 1,
    waveTime: 0,
    score: 0,
    best: loadBest(),
    lives: START_LIVES,
    combo: 0,
    bestCombo: 0,
    caught: 0,
    missed: 0,
    player: {
      x: WIDTH / 2,
      y: CATCH_Y,
      vx: 0,
      invulnerable: 0,
      tilt: 0,
    },
    falls,
    bursts: [],
    shake: 0,
    flash: 0,
    moteTimer: 0.5,
    wispTimer: 1.8,
    starTimer: 6,
    message: '',
    messageTime: 0,
    random: rng,
  };
}

// Mulai permainan baru dari dunia yang sudah ada.
export function startGame(world) {
  world.phase = PHASE_PLAY;
  world.time = 0;
  world.waveTime = 0;
  world.wave = 1;
  world.score = 0;
  world.lives = START_LIVES;
  world.combo = 0;
  world.bestCombo = 0;
  world.caught = 0;
  world.missed = 0;
  world.shake = 0;
  world.flash = 0;
  world.player.x = WIDTH / 2;
  world.player.y = CATCH_Y;
  world.player.vx = 0;
  world.player.invulnerable = 0;
  world.player.tilt = 0;
  for (const fall of world.falls) fall.active = false;
  world.bursts.length = 0;
  world.moteTimer = 0.5;
  world.wispTimer = 1.8;
  world.starTimer = 6;
  world.message = 'Wave 1 — catch the light!';
  world.messageTime = 2;
}

// Nyalakan satu slot pool kosong sebagai benda jatuh baru.
function spawnFall(world, kind) {
  const slot = world.falls.find((fall) => !fall.active);
  if (!slot) return;
  const rand = world.random;
  const wave = world.wave;
  slot.active = true;
  slot.kind = kind;
  slot.x = 40 + rand() * (WIDTH - 80);
  slot.y = -30;
  slot.wobble = 20 + rand() * 50;
  slot.phase = rand() * Math.PI * 2;
  slot.spin = rand() * 2 - 1;
  if (kind === 'mote') {
    slot.r = MOTE_RADIUS;
    slot.vy = MOTE_BASE_SPEED + MOTE_SPEED_PER_WAVE * (wave - 1) + (rand() * 70 - 35);
  } else if (kind === 'wisp') {
    slot.r = WISP_RADIUS;
    slot.vy = WISP_BASE_SPEED + WISP_SPEED_PER_WAVE * (wave - 1) + (rand() * 80 - 40);
  } else {
    slot.r = STAR_RADIUS;
    slot.vy = STAR_SPEED;
  }
}

// Ubah x pointer (piksel CSS) menjadi koordinat lapangan,
// memakai fungsi rect dari input bila tersedia.
function pointerToFieldX(input, pointerX) {
  if (!input || typeof input.rect !== 'function') return pointerX;
  const rect = input.rect();
  if (!rect || !rect.width) return pointerX;
  const left = rect.left || 0;
  return ((pointerX - left) / rect.width) * WIDTH;
}

// Majukan simulasi satu langkah. Hanya berjalan saat fase play.
export function update(world, input, dt) {
  if (world.phase !== PHASE_PLAY) return;
  const step = dt || 0;
  const rand = world.random;
  const player = world.player;

  world.time += step;
  world.waveTime += step;

  // Luruhkan efek sementara.
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 30 * step);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - step);
  if (world.messageTime > 0) {
    world.messageTime -= step;
    if (world.messageTime <= 0) world.message = '';
  }
  if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - step);

  // Jam wave: 18 detik per wave, mentok di wave 12.
  const nextWave = Math.min(MAX_WAVE, 1 + Math.floor(world.waveTime / WAVE_DURATION));
  if (nextWave !== world.wave) {
    world.wave = nextWave;
    world.message = `Wave ${nextWave} — faster now!`;
    world.messageTime = 1.8;
  }

  // ---- Kemudi ----
  const pointerX = input && typeof input.pointer === 'function' ? input.pointer() : null;
  if (pointerX !== null && pointerX !== undefined) {
    const target = pointerToFieldX(input, pointerX);
    const diff = target - player.x;
    const maxMove = PLAYER_SPEED * step;
    const move = Math.max(-maxMove, Math.min(maxMove, diff));
    player.vx = step > 0 ? move / step : 0;
    player.x += move;
  } else {
    const dir = input && typeof input.direction === 'function' ? input.direction() : 0;
    player.vx = dir * PLAYER_SPEED;
    player.x += player.vx * step;
  }
  player.x = Math.max(PLAYER_RADIUS, Math.min(WIDTH - PLAYER_RADIUS, player.x));
  player.tilt = player.vx / PLAYER_SPEED;

  // ---- Spawn ----
  world.moteTimer -= step;
  if (world.moteTimer <= 0) {
    spawnFall(world, 'mote');
    world.moteTimer = moteInterval(world.wave) * (0.7 + rand() * 0.6);
  }
  world.wispTimer -= step;
  if (world.wispTimer <= 0) {
    spawnFall(world, 'wisp');
    world.wispTimer = wispInterval(world.wave) * (0.7 + rand() * 0.6);
  }
  world.starTimer -= step;
  if (world.starTimer <= 0) {
    spawnFall(world, 'star');
    world.starTimer = (9 + rand() * 4) * (0.7 + rand() * 0.6);
  }

  // ---- Benda jatuh, lolos, dan tangkap ----
  for (const fall of world.falls) {
    if (!fall.active) continue;
    fall.phase += 3 * step;
    fall.y += fall.vy * step;
    fall.x += Math.sin(fall.phase) * fall.wobble * step;

    if (fall.y > HEIGHT + 40) {
      fall.active = false;
      if (fall.kind === 'mote') {
        world.missed += 1;
        world.combo = 0;
      }
      continue;
    }

    const dx = fall.x - player.x;
    const dy = fall.y - player.y;
    const reach = fall.r + PLAYER_RADIUS * 0.85;
    if (dx * dx + dy * dy >= reach * reach) continue;

    if (fall.kind === 'mote') {
      fall.active = false;
      world.combo += 1;
      if (world.combo > world.bestCombo) world.bestCombo = world.combo;
      const multiplier = 1 + Math.min(world.combo - 1, COMBO_CAP) * 0.1;
      world.score += Math.round(MOTE_VALUE * multiplier);
      world.caught += 1;
      burst(world, fall.x, fall.y, 10, '#ffe27a');
    } else if (fall.kind === 'star') {
      fall.active = false;
      world.combo += 1;
      if (world.combo > world.bestCombo) world.bestCombo = world.combo;
      world.score += STAR_VALUE;
      world.caught += 1;
      world.message = 'Bright star! +50';
      world.messageTime = 1.2;
      burst(world, fall.x, fall.y, 16, '#7df9ff');
    } else if (fall.kind === 'wisp' && player.invulnerable <= 0) {
      fall.active = false;
      world.lives -= 1;
      world.combo = 0;
      player.invulnerable = PLAYER_INVULNERABLE;
      world.shake = 10;
      world.flash = 0.35;
      burst(world, fall.x, fall.y, 18, '#8b5cf6');
      if (world.lives <= 0) {
        world.lives = 0;
        world.phase = PHASE_OVER;
        world.message = '';
        world.messageTime = 0;
        if (world.score > world.best) {
          world.best = world.score;
          saveBest(world.best);
        }
      } else {
        world.message = 'Ouch! A wisp got you.';
        world.messageTime = 1.4;
      }
    }
  }

  // ---- Partikel ledakan ----
  for (let i = world.bursts.length - 1; i >= 0; i -= 1) {
    const part = world.bursts[i];
    part.x += part.vx * step;
    part.y += part.vy * step;
    part.vy += GRAVITY * step;
    part.life -= step;
    if (part.life <= 0) world.bursts.splice(i, 1);
  }

  // GROUND_Y dipakai render untuk garis tanah; simulasi tidak
  // membutuhkannya selain sebagai pengingat batas bawah lapangan.
  void GROUND_Y;
}

export default createWorld;
