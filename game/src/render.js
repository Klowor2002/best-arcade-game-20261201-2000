// render.js — drawing the game and its HUD, one frame at a time.
//
// The HUD contract never changes, on any screen: the SCORE sits at the
// top centre, the WAVE number at the top left, and the HULL icons in
// the top right corner. Title, banners and game over are drawn over a
// live field, so every screenshot — including the cover — shows a
// complete arcade game, readable at a glance when shrunk.

import { PALETTE, SCORING, VIEW } from './config.js';
import { drawDrone, drawDyingStar, drawGoldShard, drawHullIcon, drawShard, drawSky, drawSlag } from './sprites.js';

export function formatScore(value) {
  return String(Math.max(0, Math.floor(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function drawGame(ctx, world, stars, time) {
  drawSky(ctx, stars, time);
  drawDyingStar(ctx, time);
  drawDeckLine(ctx);

  for (const entity of world.entities) {
    if (entity.kind === 'slag') drawSlag(ctx, entity, time);
    else if (entity.kind === 'gold') drawGoldShard(ctx, entity, time);
    else drawShard(ctx, entity, time);
  }

  drawParticles(ctx, world);
  if (!(world.state === 'over')) drawDrone(ctx, world.drone, time);
  drawFloaters(ctx, world);
  drawHud(ctx, world, time);

  if (world.banner && time < world.banner.until && world.state === 'playing') {
    drawBanner(ctx, world.banner);
  }
  if (world.state === 'ready') drawTitleScreen(ctx, world, time);
  if (world.state === 'over') drawGameOverScreen(ctx, world);
}

function drawDeckLine(ctx) {
  ctx.strokeStyle = 'rgba(183, 168, 232, 0.25)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(24, VIEW.floorY + 8);
  ctx.lineTo(VIEW.width - 24, VIEW.floorY + 8);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawParticles(ctx, world) {
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = '700 24px system-ui, sans-serif';
  for (const floater of world.floaters) {
    ctx.globalAlpha = Math.min(1, floater.life * 1.6);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

// Score top centre, wave top left, hull top right — always.
function drawHud(ctx, world, time) {
  ctx.fillStyle = 'rgba(8, 4, 20, 0.88)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudTop);
  ctx.fillStyle = PALETTE.netAmber;
  ctx.fillRect(0, VIEW.hudTop - 3, VIEW.width, 3);

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '800 30px system-ui, sans-serif';
  const waveLabel = world.params.shower ? `WAVE ${world.wave} - SHOWER` : `WAVE ${world.wave}`;
  ctx.fillText(waveLabel, 26, 42);

  const wind = world.windAt(time);
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  const arrow = wind < -4 ? '<-- WIND' : wind > 4 ? 'WIND -->' : 'WIND CALM';
  ctx.fillText(arrow, 28, 62 - 4);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW.width / 2, 22);
  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '800 36px system-ui, sans-serif';
  ctx.fillText(formatScore(world.score), VIEW.width / 2, 56);

  if (world.chain >= 2) {
    ctx.fillStyle = PALETTE.chainHot;
    ctx.font = '800 25px system-ui, sans-serif';
    ctx.fillText(`CHAIN x${world.multiplier()}`, VIEW.width / 2, 92);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('HULL', VIEW.width - 26, 22);
  for (let i = 0; i < SCORING.startingHull; i += 1) {
    const filled = i < world.hull;
    drawHullIcon(ctx, VIEW.width - 118 + i * 40, 44, filled);
  }
}

function drawBanner(ctx, banner) {
  ctx.save();
  ctx.textAlign = 'center';
  const width = 640;
  const x = (VIEW.width - width) / 2;
  ctx.fillStyle = PALETTE.bannerBg;
  ctx.beginPath();
  ctx.roundRect(x, 108, width, 86, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.netAmber;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(banner.text, VIEW.width / 2, 148);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(banner.sub, VIEW.width / 2, 178);
  ctx.restore();
}

function drawTitleScreen(ctx, world, time) {
  ctx.save();
  ctx.textAlign = 'center';

  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.shardCyan;
  ctx.shadowBlur = 26;
  ctx.fillText('STARFORGE', VIEW.width / 2, 218);
  ctx.fillText('SALVAGE', VIEW.width / 2, 304);
  ctx.shadowBlur = 0;

  ctx.fillStyle = PALETTE.netAmber;
  ctx.font = '700 25px system-ui, sans-serif';
  ctx.fillText('Catch the star-metal. Dodge the slag.', VIEW.width / 2, 348);

  ctx.fillStyle = PALETTE.panelBg;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 330, 382, 660, 118, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText('Steer with ARROWS / WASD or the MOUSE', VIEW.width / 2, 418);
  ctx.fillText('Shards in the net build your CHAIN - up to x8', VIEW.width / 2, 450);
  ctx.fillText('Graze slag for +25 - touch it and lose a hull (3)', VIEW.width / 2, 482);

  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.fillStyle = PALETTE.chainHot;
    ctx.font = '800 27px system-ui, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO FLY', VIEW.width / 2, 548);
  }
  ctx.restore();
}

function drawGameOverScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 2, 14, 0.45)';
  ctx.fillRect(0, VIEW.hudTop, VIEW.width, VIEW.height - VIEW.hudTop);

  ctx.fillStyle = PALETTE.panelBg;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 360, 128, 720, 452, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.danger;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '900 62px system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW.width / 2, 208);

  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 256);
  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillText(formatScore(world.score), VIEW.width / 2, 330);

  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textMain;
  const rows = [
    `WAVE REACHED  ${world.wave}`,
    `BEST CHAIN  x${Math.max(1, world.bestChain)}`,
    `SHARDS SALVAGED  ${world.shardsCaught}`,
    `SLAG GRAZES  ${world.grazes}`,
  ];
  rows.forEach((row, index) => {
    ctx.fillText(row, VIEW.width / 2, 386 + index * 38);
  });

  ctx.fillStyle = PALETTE.chainHot;
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW.width / 2, 556);
  ctx.restore();
}

export function drawPausedBadge(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.bannerBg;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 170, 300, 340, 84, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 352);
  ctx.restore();
}
