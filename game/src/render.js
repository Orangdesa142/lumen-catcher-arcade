// Canvas painter for Lumen Catcher.
// Everything is drawn in a fixed 1280x720 field; the main loop scales the
// context to the window, so this module never worries about screen size.
import { FIELD, PLAYER, PALETTE, FONT } from './config.js';

const { width: W, height: H, groundY } = FIELD;

// Small helpers shared by the draw routines below.
function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function glow(ctx, x, y, r, colour, strength) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = strength;
  ctx.fillStyle = g;
  circle(ctx, x, y, r);
  ctx.globalAlpha = 1;
}

function heartPath(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.1, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
  ctx.closePath();
}

function drawStarShape(ctx, x, y, r, rotation) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = rotation + (i * Math.PI) / 5 - Math.PI / 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// ---- falling objects -------------------------------------------------------

function drawMote(ctx, fall) {
  const { x, y, r } = fall;
  glow(ctx, x, y, r * 3.2, PALETTE.mote, 0.55);
  ctx.fillStyle = PALETTE.mote;
  circle(ctx, x, y, r);
  ctx.fillStyle = PALETTE.moteCore;
  circle(ctx, x, y, r * 0.55);
}

function drawStarPickup(ctx, fall, time) {
  const { x, y, r } = fall;
  glow(ctx, x, y, r * 3, PALETTE.star, 0.5);
  ctx.fillStyle = PALETTE.star;
  drawStarShape(ctx, x, y, r * 1.15, fall.spin * time);
  ctx.fill();
}

function drawWisp(ctx, fall, time) {
  const { x, y, r } = fall;
  glow(ctx, x, y, r * 3.4, PALETTE.wisp, 0.5);
  // Spiky silhouette, slowly turning.
  ctx.fillStyle = PALETTE.wisp;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.8);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const radius = i % 2 === 0 ? r * 1.5 : r * 0.75;
    const angle = (i * Math.PI) / 8;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Dark core with two glowing eyes.
  ctx.fillStyle = PALETTE.wispCore;
  circle(ctx, x, y, r * 0.62);
  ctx.fillStyle = '#f4e8ff';
  circle(ctx, x - r * 0.28, y - r * 0.1, r * 0.14);
  circle(ctx, x + r * 0.28, y - r * 0.1, r * 0.14);
}

// ---- the player lantern ----------------------------------------------------

function drawLantern(ctx, world) {
  const p = world.player;
  // Invulnerability blink: hidden for half of each 12 Hz cycle.
  if (p.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) return;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.tilt * 0.25);

  glow(ctx, 0, 0, PLAYER.radius * 2.6, PALETTE.lanternGlow, 0.6);

  // Body: warm lantern circle with a brighter inner disc.
  ctx.fillStyle = PALETTE.lantern;
  circle(ctx, 0, 0, PLAYER.radius);
  ctx.fillStyle = 'rgba(255, 244, 200, 0.85)';
  circle(ctx, 0, 0, PLAYER.radius * 0.62);

  // Cap and arched handle on top.
  ctx.fillStyle = '#3a2c14';
  ctx.fillRect(-PLAYER.radius * 0.5, -PLAYER.radius - 8, PLAYER.radius, 9);
  ctx.strokeStyle = '#3a2c14';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -PLAYER.radius - 6, PLAYER.radius * 0.42, Math.PI, 0);
  ctx.stroke();

  // Cheerful face.
  ctx.fillStyle = '#2b1d08';
  circle(ctx, -PLAYER.radius * 0.32, -PLAYER.radius * 0.12, 3.4);
  circle(ctx, PLAYER.radius * 0.32, -PLAYER.radius * 0.12, 3.4);
  ctx.strokeStyle = '#2b1d08';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, PLAYER.radius * 0.08, PLAYER.radius * 0.32, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();

  ctx.restore();
}

// ---- HUD -------------------------------------------------------------------

function drawHud(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.font = `700 44px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`SCORE ${world.score}`, W / 2, 44);

  if (world.combo >= 3) {
    ctx.font = `700 26px ${FONT}`;
    ctx.fillStyle = PALETTE.combo;
    ctx.fillText(`COMBO x${world.combo}`, W / 2, 82);
  }

  // Lives as hearts in the top-left corner.
  const heartXs = [28, 66, 104];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < world.lives ? PALETTE.heart : 'rgba(255, 255, 255, 0.18)';
    heartPath(ctx, heartXs[i], 34, 11);
    ctx.fill();
  }

  ctx.textAlign = 'right';
  ctx.font = `700 30px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`WAVE ${world.wave}`, W - 28, 40);

  ctx.textAlign = 'left';
  ctx.font = `400 18px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`caught ${world.caught}`, 28, 70);

  // Floating announcement, fading out with messageTime.
  if (world.messageTime > 0 && world.message) {
    ctx.globalAlpha = Math.min(1, world.messageTime);
    ctx.textAlign = 'center';
    ctx.font = `700 30px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(world.message, W / 2, 140);
    ctx.globalAlpha = 1;
  }
}

// ---- full-screen overlays --------------------------------------------------

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(5, 8, 20, ${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function drawStartScreen(ctx, world) {
  dim(ctx, 0.62);
  ctx.textAlign = 'center';

  ctx.font = `800 84px ${FONT}`;
  ctx.fillStyle = PALETTE.lantern;
  ctx.fillText('LUMEN CATCHER', W / 2, 220);

  ctx.font = `400 30px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Catch the falling light. Dodge the shadow wisps.', W / 2, 290);

  ctx.font = `400 24px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Move with arrows or A/D, or hold the mouse. Space to start.', W / 2, 340);
  ctx.fillText('Streaks build your combo. Wisps cost a heart.', W / 2, 376);

  if (world.best > 0) {
    ctx.font = `700 26px ${FONT}`;
    ctx.fillStyle = PALETTE.combo;
    ctx.fillText(`Best score: ${world.best}`, W / 2, 440);
  }

  ctx.globalAlpha = 0.6 + Math.sin(world.time * 4) * 0.4;
  ctx.font = `700 30px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('PRESS SPACE TO PLAY', W / 2, 520);
  ctx.globalAlpha = 1;
}

function drawGameOverScreen(ctx, world) {
  dim(ctx, 0.66);
  ctx.textAlign = 'center';

  ctx.font = `800 72px ${FONT}`;
  ctx.fillStyle = PALETTE.heart;
  ctx.fillText('GAME OVER', W / 2, 240);

  ctx.font = `700 44px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`Final score: ${world.score}`, W / 2, 320);

  ctx.font = `400 26px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Wave ${world.wave}  •  ${world.caught} motes caught  •  best combo x${world.bestCombo}`, W / 2, 372);

  if (world.score >= world.best && world.score > 0) {
    ctx.font = `700 28px ${FONT}`;
    ctx.fillStyle = PALETTE.combo;
    ctx.fillText('★ NEW BEST SCORE ★', W / 2, 420);
  }

  ctx.globalAlpha = 0.6 + Math.sin(world.time * 4) * 0.4;
  ctx.font = `700 28px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('PRESS SPACE TO PLAY AGAIN', W / 2, 500);
  ctx.globalAlpha = 1;
}

// ---- main entry point ------------------------------------------------------

export function draw(ctx, world, stars) {
  ctx.save();

  // Screen shake while it lasts.
  if (world.shake > 0) {
    const s = world.shake;
    ctx.translate((Math.random() * 2 - 1) * s, (Math.random() * 2 - 1) * s);
  }

  // Night sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, W + 40, H + 40);

  // Twinkling background stars.
  ctx.fillStyle = '#ffffff';
  for (const star of stars) {
    ctx.globalAlpha = 0.25 + star.tw * 0.55;
    ctx.fillRect(star.x, star.y, star.r, star.r);
  }
  ctx.globalAlpha = 1;

  // Moon with a soft halo and two craters.
  glow(ctx, 1080, 110, 90, 'rgba(223, 230, 255, 0.35)', 0.8);
  ctx.fillStyle = '#dfe6ff';
  circle(ctx, 1080, 110, 42);
  ctx.fillStyle = '#b9c4e8';
  circle(ctx, 1066, 100, 8);
  circle(ctx, 1094, 122, 6);

  // Dark hill and its rim line.
  ctx.fillStyle = PALETTE.ground;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, groundY);
  ctx.quadraticCurveTo(W / 2, groundY - 34, W, groundY);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2c3760';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.quadraticCurveTo(W / 2, groundY - 34, W, groundY);
  ctx.stroke();

  // Falling objects.
  for (const fall of world.falls) {
    if (!fall.active) continue;
    if (fall.kind === 'mote') drawMote(ctx, fall);
    else if (fall.kind === 'star') drawStarPickup(ctx, fall, world.time);
    else if (fall.kind === 'wisp') drawWisp(ctx, fall, world.time);
  }

  // Burst particles.
  for (const burst of world.bursts) {
    ctx.globalAlpha = Math.max(0, burst.life / burst.max);
    ctx.fillStyle = burst.colour;
    circle(ctx, burst.x, burst.y, burst.r);
  }
  ctx.globalAlpha = 1;

  // Player lantern.
  drawLantern(ctx, world);

  // HUD.
  drawHud(ctx, world);

  // Phase overlays.
  if (world.phase === 'start') drawStartScreen(ctx, world);
  else if (world.phase === 'over') drawGameOverScreen(ctx, world);

  // Red flash when the lantern is hit.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(128, 60, 200, ${world.flash * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.restore();
}

// The HUD is drawn directly on the canvas, so there is no separate DOM
// panel to paint. Kept as an exported hook for the main loop.
export function drawPanel(ctx) {
  // Intentionally empty.
}
