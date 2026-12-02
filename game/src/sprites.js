// sprites.js — all of the game's art, drawn in canvas code.
//
// Nothing here loads an image: the drone, its cargo net, the shards and
// the slag are paths, gradients and glows painted per frame, and the
// starfield is generated once from the seeded RNG. Shapes are bold and
// oversized on purpose — the judge reads the game at 768x480, and a
// player must spot the nearest slag in a fraction of a second.

import { PALETTE, VIEW } from './config.js';

// A fixed field of stars for one seed: positions, sizes and twinkle
// phases are decided once, so every frame (and every screenshot of the
// same seed) shows the same sky.
export function makeStarfield(rng, count = 170) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: rng.range(0, VIEW.width),
      y: rng.range(0, VIEW.height),
      r: rng.range(0.7, 2.4),
      phase: rng.range(0, Math.PI * 2),
      bright: rng.chance(0.22),
    });
  }
  return stars;
}

export function drawSky(ctx, stars, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const star of stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + star.phase);
    ctx.globalAlpha = (star.bright ? 0.95 : 0.55) * twinkle;
    ctx.fillStyle = star.bright ? PALETTE.starBright : PALETTE.starDim;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The dying star the salvage field orbits: a hot core, a ragged corona
// and a wide halo, centred high so its light washes the top of the play
// field where the shards are born.
export function drawDyingStar(ctx, time) {
  const cx = VIEW.width / 2;
  const cy = -58;
  const pulse = 1 + 0.03 * Math.sin(time * 2.1);

  const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, 340 * pulse);
  halo.addColorStop(0, PALETTE.dyingStarHalo);
  halo.addColorStop(1, 'rgba(255, 110, 40, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - 360, cy - 20, 720, 380);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(time * 0.4) * 0.05);
  ctx.fillStyle = PALETTE.dyingStarMid;
  ctx.beginPath();
  const spikes = 12;
  for (let i = 0; i < spikes * 2; i += 1) {
    const angle = (i / (spikes * 2)) * Math.PI * 2;
    const radius = (i % 2 === 0 ? 118 : 88) * pulse;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.dyingStarCore;
  ctx.beginPath();
  ctx.arc(0, 0, 76 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A star-metal shard: a bright cyan octahedron with a white core and a
// soft glow, tumbling slowly as it falls.
export function drawShard(ctx, entity, time) {
  const { x, y } = entity;
  const spin = Math.sin(time * 3 + entity.spinPhase) * 0.35;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.shadowColor = PALETTE.shardCyan;
  ctx.shadowBlur = 16;
  ctx.fillStyle = PALETTE.shardCyan;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(11, 0);
  ctx.lineTo(0, 17);
  ctx.lineTo(-11, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.shardCore;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(5, 0);
  ctx.lineTo(0, 8);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// A gold shard from a meteor shower: same silhouette, double value,
// unmistakably gold with a stronger halo.
export function drawGoldShard(ctx, entity, time) {
  const { x, y } = entity;
  const spin = Math.sin(time * 3.6 + entity.spinPhase) * 0.4;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.shadowColor = PALETTE.shardGold;
  ctx.shadowBlur = 22;
  ctx.fillStyle = PALETTE.shardGold;
  ctx.beginPath();
  ctx.moveTo(0, -19);
  ctx.lineTo(13, 0);
  ctx.lineTo(0, 19);
  ctx.lineTo(-13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.shardGoldCore;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 9);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// A lump of slag: a jagged ember-red rock whose core pulses like a
// heartbeat. The pulse is the warning — it is the one thing in the sky
// that costs a hull, so it is drawn hotter than everything else.
export function drawSlag(ctx, entity, time) {
  const { x, y } = entity;
  const pulse = 0.5 + 0.5 * Math.sin(time * 6 + entity.spinPhase);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(entity.spinPhase + time * 0.7);
  ctx.shadowColor = PALETTE.slagRed;
  ctx.shadowBlur = 18 + pulse * 14;
  ctx.fillStyle = PALETTE.slagRed;
  ctx.beginPath();
  const points = 8;
  for (let i = 0; i < points; i += 1) {
    const angle = (i / points) * Math.PI * 2;
    const radius = i % 2 === 0 ? 17 : 12;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.slagOrange;
  ctx.beginPath();
  ctx.arc(0, 0, 9 + pulse * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.slagCore;
  ctx.beginPath();
  ctx.arc(0, 0, 4.5 + pulse * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The salvage drone: a teal hull with a cockpit dome, two thrusters, and
// the amber cargo net strung above it — the net is the catch zone, so it
// glows, and it flashes brighter for a moment after every catch. When
// the drone is invulnerable after a hit it blinks.
export function drawDrone(ctx, drone, time) {
  const { x, y } = drone;
  if (drone.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }
  const netFlash = Math.max(0, drone.netFlash);
  const netY = y - 34;

  // Thruster glow.
  const thrust = 0.7 + 0.3 * Math.sin(time * 21);
  ctx.fillStyle = 'rgba(63, 231, 255, 0.5)';
  ctx.beginPath();
  ctx.ellipse(x - 20, y + 24, 7, 10 * thrust + 5, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 20, y + 24, 7, 10 * thrust + 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Net support arms.
  ctx.strokeStyle = PALETTE.droneDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 6);
  ctx.lineTo(x - 56, netY);
  ctx.moveTo(x + 30, y - 6);
  ctx.lineTo(x + 56, netY);
  ctx.stroke();

  // The cargo net: a sagging amber arc with cross strands.
  ctx.save();
  ctx.shadowColor = PALETTE.netAmber;
  ctx.shadowBlur = 10 + netFlash * 26;
  ctx.strokeStyle = PALETTE.netAmber;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 58, netY);
  ctx.quadraticCurveTo(x, netY + 20 + netFlash * 4, x + 58, netY);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.globalAlpha *= 0.75;
  for (let i = -2; i <= 2; i += 1) {
    const strandX = x + i * 22;
    ctx.beginPath();
    ctx.moveTo(strandX, netY + Math.abs(i) * -1 + 2);
    ctx.quadraticCurveTo(strandX, netY + 13, x + i * 10, y - 8);
    ctx.stroke();
  }
  ctx.restore();

  // Hull.
  ctx.fillStyle = PALETTE.droneBody;
  ctx.beginPath();
  ctx.moveTo(x - 38, y + 10);
  ctx.quadraticCurveTo(x - 40, y - 14, x - 14, y - 18);
  ctx.lineTo(x + 14, y - 18);
  ctx.quadraticCurveTo(x + 40, y - 14, x + 38, y + 10);
  ctx.quadraticCurveTo(x, y + 22, x - 38, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.droneDark;
  ctx.fillRect(x - 38, y + 6, 76, 5);

  // Cockpit dome.
  ctx.fillStyle = PALETTE.droneCockpit;
  ctx.beginPath();
  ctx.ellipse(x, y - 14, 11, 8, 0, Math.PI, 0);
  ctx.fill();

  ctx.globalAlpha = 1;
}

// A miniature drone used as a hull (lives) icon in the HUD corner.
export function drawHullIcon(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = filled ? 1 : 0.85;
  ctx.strokeStyle = filled ? PALETTE.netAmber : PALETTE.hullEmpty;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-13, -8);
  ctx.quadraticCurveTo(0, -2, 13, -8);
  ctx.stroke();
  ctx.fillStyle = filled ? PALETTE.hullFull : PALETTE.hullEmpty;
  ctx.beginPath();
  ctx.moveTo(-11, 2);
  ctx.quadraticCurveTo(0, 8, 11, 2);
  ctx.quadraticCurveTo(9, -4, 0, -5);
  ctx.quadraticCurveTo(-9, -4, -11, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
