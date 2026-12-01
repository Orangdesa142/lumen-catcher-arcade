// Screenshot scenes: deterministic setups the maker uses to photograph the game.
// ?shot=start shows the title screen, ?shot=play a busy mid-game moment,
// ?shot=end the game-over screen with a final score. The seed keeps them repeatable.

import { FIELD, PLAYER } from './config.js';
import { PHASE_START, PHASE_PLAY, PHASE_OVER, startGame } from './world.js';

export function applyShot(world, shot, seed) {
  if (shot === 'start') {
    world.phase = PHASE_START;
    world.time = 1.2;
    world.best = 1240;
    world.score = 0;
    world.wave = 1;
    world.lives = 3;
    // A few motes and a wisp drifting down behind the title.
    const spots = [
      { kind: 'mote', x: 240, y: 180 },
      { kind: 'mote', x: 420, y: 120 },
      { kind: 'mote', x: 860, y: 200 },
      { kind: 'wisp', x: 640, y: 150 },
      { kind: 'mote', x: 1020, y: 260 },
    ];
    let i = 0;
    for (const f of world.falls) {
      if (i >= spots.length) break;
      f.active = true;
      f.kind = spots[i].kind;
      f.x = spots[i].x;
      f.y = spots[i].y;
      f.vy = 120;
      f.r = spots[i].kind === 'wisp' ? 18 : 14;
      f.wobble = 20;
      f.phase = i;
      f.spin = 0;
      i++;
    }
    return;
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
    world.message = '';
    world.messageTime = 0;
    // A busy sky: motes to catch, wisps to dodge, a star up high.
    const spots = [
      { kind: 'mote', x: 180, y: 140 },
      { kind: 'mote', x: 320, y: 260 },
      { kind: 'wisp', x: 480, y: 120 },
      { kind: 'mote', x: 560, y: 340 },
      { kind: 'star', x: 700, y: 90 },
      { kind: 'mote', x: 820, y: 220 },
      { kind: 'wisp', x: 960, y: 160 },
      { kind: 'mote', x: 1080, y: 300 },
      { kind: 'mote', x: 1180, y: 120 },
      { kind: 'wisp', x: 240, y: 420 },
    ];
    let i = 0;
    for (const f of world.falls) {
      if (i >= spots.length) break;
      f.active = true;
      f.kind = spots[i].kind;
      f.x = spots[i].x;
      f.y = spots[i].y;
      f.vy = 200;
      f.r = spots[i].kind === 'wisp' ? 18 : spots[i].kind === 'star' ? 20 : 14;
      f.wobble = 24;
      f.phase = i * 0.7;
      f.spin = 0.4;
      i++;
    }
    world.player.x = FIELD.width / 2 - 40;
    return;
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
    world.message = '';
    return;
  }
}
