// Semua efek suara disintesis langsung dengan WebAudio —
// tanpa satu pun file audio. AudioContext dibuat malas
// (baru saat suara pertama dibutuhkan) supaya tidak ada
// bunyi sebelum pemain berinteraksi dengan halaman.

const MASTER_VOLUME = 0.18;

export function createAudio() {
  let context = null;
  let master = null;

  // Siapkan context + master gain sekali saja; aman dipanggil berulang.
  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') {
        context.resume().catch(() => {});
      }
      return context;
    }
    try {
      const AudioCtor =
        typeof window !== 'undefined'
          ? window.AudioContext || window.webkitAudioContext
          : null;
      if (!AudioCtor) return null;
      context = new AudioCtor();
      master = context.createGain();
      master.gain.value = MASTER_VOLUME;
      master.connect(context.destination);
      if (context.state === 'suspended') {
        context.resume().catch(() => {});
      }
    } catch {
      context = null;
      master = null;
    }
    return context;
  }

  // Satu nada: frekuensi awal, durasi, bentuk gelombang, volume,
  // jeda sebelum bunyi, dan (opsional) frekuensi akhir untuk luncuran.
  function tone(freq, duration, type = 'sine', volume = 0.4, delay = 0, slideTo = null) {
    const ctx = ensureContext();
    if (!ctx || !master) return;
    try {
      const startAt = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startAt);
      if (slideTo !== null && slideTo !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), startAt + duration);
      }
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(startAt);
      osc.stop(startAt + duration + 0.05);
    } catch {
      // Suara gagal tidak boleh merusak permainan.
    }
  }

  return {
    // Panggil saat pemain pertama berinteraksi, agar suara diizinkan.
    unlock() {
      ensureContext();
    },

    // Tangkap mote: dua nada sinus, nada naik mengikuti combo.
    catch(combo = 0) {
      const capped = Math.min(combo || 0, 12);
      const base = 520 + 30 * capped;
      tone(base, 0.14, 'sine', 0.4, 0);
      tone(base * 1.5, 0.18, 'sine', 0.35, 0.06);
    },

    // Tangkap bintang: arpeggio tiga nada sinus yang cerah.
    star() {
      tone(880, 0.16, 'sine', 0.4, 0);
      tone(1174, 0.16, 'sine', 0.4, 0.08);
      tone(1568, 0.24, 'sine', 0.4, 0.16);
    },

    // Kena wisp: dentuman rendah yang meluncur turun.
    hurt() {
      tone(160, 0.3, 'sawtooth', 0.35, 0, 70);
      tone(90, 0.35, 'triangle', 0.4, 0, 45);
    },

    // Wave baru: fanfare tiga nada triangle, dasar naik per wave.
    wave(n = 1) {
      const base = 440 + 20 * Math.min(n || 1, 10);
      tone(base, 0.14, 'triangle', 0.35, 0);
      tone(base * 1.25, 0.14, 'triangle', 0.35, 0.09);
      tone(base * 1.5, 0.22, 'triangle', 0.35, 0.18);
    },

    // Game over: tiga nada triangle menurun.
    over() {
      tone(392, 0.22, 'triangle', 0.4, 0);
      tone(311, 0.22, 'triangle', 0.4, 0.18);
      tone(233, 0.4, 'triangle', 0.4, 0.36);
    },
  };
}

export default createAudio;
