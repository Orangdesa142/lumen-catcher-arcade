// Lumen Catcher — semua angka tuning dan warna terpusat di sini.
// Nilai-nilai di bawah adalah data permainan; ubah satu tempat,
// seluruh simulasi dan gambar ikut berubah.

// ---- Lapangan dan detak simulasi ----
export const WIDTH = 1280;
export const HEIGHT = 720;
export const LOGICAL_WIDTH = WIDTH;
export const LOGICAL_HEIGHT = HEIGHT;
export const GROUND_Y = 672;
export const STEP = 1 / 60;
export const FIXED_DT = STEP;

// ---- Pemain (lentera kecil) ----
export const PLAYER_RADIUS = 30;
export const PLAYER_SPEED = 620;
export const PLAYER_INVULNERABLE = 1.6;
export const PLAYER_INVULN_SECONDS = PLAYER_INVULNERABLE;
export const CATCH_Y = 600;
export const START_LIVES = 3;
export const LIVES = START_LIVES;

// ---- Mote cahaya emas ----
export const MOTE_RADIUS = 14;
export const MOTE_BASE_SPEED = 200;
export const MOTE_SPEED_PER_WAVE = 26;
export const MOTE_SPEED_JITTER = 70;
export const MOTE_SPAWN_INTERVAL = 0.85;
export const MOTE_SPAWN_MIN = 0.3;
export const MOTE_VALUE = 10;
export const MOTE_POINTS = MOTE_VALUE;

// ---- Wisp bayangan ungu ----
export const WISP_RADIUS = 18;
export const WISP_BASE_SPEED = 230;
export const WISP_SPEED_PER_WAVE = 30;
export const WISP_SPEED_JITTER = 80;
export const WISP_SPAWN_INTERVAL = 2.2;
export const WISP_SPAWN_MIN = 0.7;

// ---- Bintang terang langka ----
export const STAR_RADIUS = 20;
export const STAR_SPEED = 170;
export const STAR_SPAWN_INTERVAL = 9;
export const STAR_SPAWN_JITTER = 4;
export const STAR_VALUE = 50;
export const STAR_POINTS = STAR_VALUE;

// ---- Gelombang (wave) dan pool ----
export const WAVE_DURATION = 18;
export const WAVE_SECONDS = WAVE_DURATION;
export const MAX_WAVE = 12;
export const POOL_SIZE = 72;
export const FALL_POOL_SIZE = POOL_SIZE;

// ---- Palet warna ----
export const COLORS = {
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
export const PALETTE = COLORS;

// ---- Teks dan penyimpanan ----
export const FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT = FONT_FAMILY;
export const BEST_KEY = 'lumen-catcher.best';

// Interval spawn mote pada wave tertentu (makin cepat tiap wave).
export function moteInterval(wave) {
  return Math.max(MOTE_SPAWN_MIN, MOTE_SPAWN_INTERVAL * Math.pow(0.9, wave - 1));
}

// Interval spawn wisp pada wave tertentu.
export function wispInterval(wave) {
  return Math.max(WISP_SPAWN_MIN, WISP_SPAWN_INTERVAL * Math.pow(0.88, wave - 1));
}

// ---- Bentuk kelompok untuk modul gambar dan loop ----
// Modul gambar dan loop utama memakai objek kelompok ini; nilainya sama
// dengan konstanta di atas, hanya dikemas per kelompok agar impornya ringkas.
export const FIELD = { width: WIDTH, height: HEIGHT, groundY: GROUND_Y };
export const PLAYER = { radius: PLAYER_RADIUS, speed: PLAYER_SPEED, invulnerable: PLAYER_INVULNERABLE, catchY: CATCH_Y };
export const MOTE = { radius: MOTE_RADIUS, speed: MOTE_BASE_SPEED, speedPerWave: MOTE_SPEED_PER_WAVE, speedJitter: MOTE_SPEED_JITTER, interval: MOTE_SPAWN_INTERVAL, intervalScale: 0.9, minInterval: MOTE_SPAWN_MIN, points: MOTE_VALUE };
export const WISP = { radius: WISP_RADIUS, speed: WISP_BASE_SPEED, speedPerWave: WISP_SPEED_PER_WAVE, speedJitter: WISP_SPEED_JITTER, interval: WISP_SPAWN_INTERVAL, intervalScale: 0.88, minInterval: WISP_SPAWN_MIN };
export const STAR = { radius: STAR_RADIUS, speed: STAR_SPEED, interval: STAR_SPAWN_INTERVAL, intervalJitter: STAR_SPAWN_JITTER, points: STAR_VALUE };
export const WAVE = { seconds: WAVE_DURATION, max: MAX_WAVE };
