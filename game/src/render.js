// Lumen Catcher — the renderer: a night sky, a glowing lantern spirit, golden
// motes, purple wisps and bright stars, all drawn on one canvas. The HUD is
// part of the picture: score at the top, hearts in a corner, wave number.

import { FIELD, PLAYER, PALETTE, FONT } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
}

export function draw(ctx, world, stars) {
  const W = FIELD.width;
  const H = FIELD.height;
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }

  // Night sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (const s of stars) {
    ctx.globalAlpha = 0.25 + s.tw * 0.55;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // A big soft moon.
  glow(ctx, 1080, 110, 46, 'rgba(220,228,255,0.35)');
  ctx.fillStyle = '#dfe6ff';
  ctx.beginPath();
  ctx.arc(1080, 110, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b9c4e8';
  ctx.beginPath();
  ctx.arc(1066, 100, 9, 0, Math.PI * 2);
  ctx.arc(1094, 122, 7, 0, Math.PI * 2);
  ctx.fill();

  // Ground: a dark hill the lantern floats above.
  ctx.fillStyle = PALETTE.ground;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  ctx.quadraticCurveTo(W / 2, FIELD.groundY - 34, W, FIELD.groundY);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c3760';
  ctx.fillRect(0, FIELD.groundY - 2, W, 3);

  // Falling things.
  for (const f of world.falls) {
    if (!f.active) continue;
    if (f.kind === 'mote') {
      glow(ctx, f.x, f.y, f.r, 'rgba(255,210,90,0.55)');
      ctx.fillStyle = PALETTE.moteCore;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.mote;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.kind === 'star') {
      glow(ctx, f.x, f.y, f.r, 'rgba(125,249,255,0.6)');
      ctx.fillStyle = PALETTE.star;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.spin * world.time);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const a2 = a + Math.PI / 5;
        ctx.lineTo(Math.cos(a) * f.r, Math.sin(a) * f.r);
        ctx.lineTo(Math.cos(a2) * f.r * 0.45, Math.sin(a2) * f.r * 0.45);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      glow(ctx, f.x, f.y, f.r, 'rgba(139,92,246,0.5)');
      ctx.fillStyle = PALETTE.wispCore;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      // Spikes.
      ctx.strokeStyle = PALETTE.wisp;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + world.time * 1.5;
        ctx.moveTo(f.x + Math.cos(a) * f.r * 0.6, f.y + Math.sin(a) * f.r * 0.6);
        ctx.lineTo(f.x + Math.cos(a) * (f.r + 8), f.y + Math.sin(a) * (f.r + 8));
      }
      ctx.stroke();
      // Angry eyes.
      ctx.fillStyle = '#e9d5ff';
      ctx.beginPath();
      ctx.arc(f.x - 6, f.y - 3, 3, 0, Math.PI * 2);
      ctx.arc(f.x + 6, f.y - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sparks.
  for (const b of world.bursts) {
    ctx.globalAlpha = Math.max(0, b.life / b.max);
    ctx.fillStyle = b.colour;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The lantern spirit.
  const p = world.player;
  const blink = p.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0;
  if (!blink) {
    glow(ctx, p.x, p.y, PLAYER.radius + 8, 'rgba(255,181,46,0.5)');
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.tilt * 0.25);
    // Glass body.
    ctx.fillStyle = PALETTE.lantern;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, -4, PLAYER.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    // Cap and handle.
    ctx.fillStyle = '#8a6d2f';
    ctx.fillRect(-14, -PLAYER.radius - 6, 28, 8);
    ctx.strokeStyle = '#8a6d2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -PLAYER.radius - 6, 10, Math.PI, 0);
    ctx.stroke();
    // Face.
    ctx.fillStyle = '#3a2c10';
    ctx.beginPath();
    ctx.arc(-10, -2, 3.4, 0, Math.PI * 2);
    ctx.arc(10, -2, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2c10';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 6, 8, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  // HUD: score at the top, hearts top-left, wave top-right, combo under the score.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText(`SCORE ${world.score}`, W / 2, 44);
  if (world.combo >= 3) {
    ctx.fillStyle = PALETTE.combo;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText(`COMBO x${world.combo}`, W / 2, 82);
  }
  ctx.textAlign = 'left';
  for (let i = 0; i < 3; i++) {
    const hx = 28 + i * 38;
    const hy = 34;
    ctx.fillStyle = i < world.lives ? PALETTE.heart : 'rgba(255,93,115,0.25)';
    ctx.beginPath();
    ctx.arc(hx, hy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 11, hy + 2);
    ctx.lineTo(hx, hy + 14);
    ctx.lineTo(hx + 11, hy + 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(`WAVE ${world.wave}`, W - 28, 40);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 18px ${FONT}`;
  ctx.fillText(`caught ${world.caught}`, W - 28, 70);

  // Floating message.
  if (world.messageTime > 0 && world.message) {
    ctx.globalAlpha = Math.min(1, world.messageTime);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(world.message, W / 2, 140);
    ctx.globalAlpha = 1;
  }

  // Start screen.
  if (world.phase === 'start') {
    ctx.fillStyle = 'rgba(8,10,26,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.lantern;
    ctx.font = `900 84px ${FONT}`;
    ctx.fillText('LUMEN CATCHER', W / 2, 220);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 30px ${FONT}`;
    ctx.fillText('Catch the falling light. Dodge the shadow wisps.', W / 2, 290);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 24px ${FONT}`;
    ctx.fillText('Move with ← → or A / D, or hold the mouse. Space to start.', W / 2, 340);
    ctx.fillText('A streak builds your combo. A wisp costs a heart.', W / 2, 376);
    if (world.best > 0) {
      ctx.fillStyle = PALETTE.combo;
      ctx.font = `700 26px ${FONT}`;
      ctx.fillText(`Best score: ${world.best}`, W / 2, 440);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 30px ${FONT}`;
    const pulse = 0.6 + Math.sin(world.time * 4) * 0.4;
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS SPACE TO PLAY', W / 2, 520);
    ctx.globalAlpha = 1;
  }

  // Game over.
  if (world.phase === 'over') {
    ctx.fillStyle = 'rgba(8,10,26,0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.heart;
    ctx.font = `900 72px ${FONT}`;
    ctx.fillText('GAME OVER', W / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(`Final score: ${world.score}`, W / 2, 320);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText(`Wave ${world.wave}  •  ${world.caught} motes caught  •  best combo x${world.bestCombo}`, W / 2, 372);
    if (world.score >= world.best && world.score > 0) {
      ctx.fillStyle = PALETTE.combo;
      ctx.font = `800 28px ${FONT}`;
      ctx.fillText('★ NEW BEST SCORE ★', W / 2, 420);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 28px ${FONT}`;
    const pulse = 0.6 + Math.sin(world.time * 4) * 0.4;
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS SPACE TO PLAY AGAIN', W / 2, 500);
    ctx.globalAlpha = 1;
  }

  // Hit flash.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(139,92,246,${world.flash * 0.5})`;
    ctx.fillRect(-20, -20, W + 40, H + 40);
  }
  ctx.restore();
}

export function drawPanel(ctx) {
  // A soft panel behind the HUD is drawn by the page CSS; nothing to do here.
}
