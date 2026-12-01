// Lumen Catcher — sounds, all synthesized with WebAudio: no audio files.
// A catch chimes higher with the combo, a wisp thuds low, a star sparkles,
// and a new wave gets a little fanfare. Audio starts on the first user gesture.

export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.18;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when = 0, slide = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    catch(combo) {
      const base = 520 + Math.min(combo, 12) * 30;
      tone(base, 0.14, 'sine', 0.5);
      tone(base * 1.5, 0.18, 'sine', 0.35, 0.05);
    },
    star() {
      tone(880, 0.12, 'sine', 0.5);
      tone(1174, 0.12, 'sine', 0.45, 0.07);
      tone(1568, 0.22, 'sine', 0.4, 0.14);
    },
    hurt() {
      tone(160, 0.3, 'sawtooth', 0.5, 0, -90);
      tone(90, 0.35, 'triangle', 0.5, 0.02, -40);
    },
    wave(n) {
      const base = 440 + Math.min(n, 10) * 20;
      tone(base, 0.12, 'triangle', 0.4);
      tone(base * 1.25, 0.12, 'triangle', 0.4, 0.09);
      tone(base * 1.5, 0.2, 'triangle', 0.4, 0.18);
    },
    over() {
      tone(392, 0.25, 'triangle', 0.45);
      tone(311, 0.25, 'triangle', 0.45, 0.22);
      tone(233, 0.5, 'triangle', 0.45, 0.44);
    },
  };
}
