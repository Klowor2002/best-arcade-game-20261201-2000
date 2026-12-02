// world.js — the simulation: spawning, physics, chain, collisions, waves.
//
// This file owns every rule of STARFORGE SALVAGE and nothing about how
// it looks. It is pure logic on a seeded RNG, stepped at a fixed 60 Hz
// by main.js, which is why a scripted autopilot can replay a run in
// Node and prove the game end to end: catch shards, build a chain,
// survive waves, and reach game over.
//
// The rules, in one place:
//  - a shard or gold shard landing in the cargo net scores; consecutive
//    catches raise the CHAIN multiplier to at most x8;
//  - a shard that falls past the floor breaks the chain;
//  - slag touching the net or hull costs 1 hull (of 3) and the chain;
//  - slag passing within a hair without touching pays a graze of
//    25 x the live chain multiplier and the chain survives;
//  - surviving a wave pays a clear bonus of 50 x the wave cleared;
//  - waves escalate by the table in config.js; every 5th is a shower.

import { DRONE, SCORING, TIMING, VIEW, waveParams } from './config.js';
import { createRng } from './rng.js';

export function createWorld(seed) {
  const rng = createRng(seed);

  const world = {
    rng,
    time: 0,
    state: 'ready', // 'ready' | 'playing' | 'over'
    score: 0,
    hull: SCORING.startingHull,
    wave: 1,
    params: waveParams(1),
    waveTime: 0,
    chain: 0,
    bestChain: 0,
    shardsCaught: 0,
    grazes: 0,
    drone: {
      x: DRONE.startX,
      y: DRONE.startY,
      invulnerable: 0,
      netFlash: 0,
      frenzy: false, // true while the chain sits at x8: the net burns gold
    },
    entities: [],
    particles: [],
    floaters: [],
    events: [],
    banner: null,
    lastHit: null,
    hitstop: 0,
    shake: 0,
    hitFlash: 0,
    spawnTimer: 0.5,
    windPhase: rng.range(0, Math.PI * 2),

    multiplier() {
      return Math.min(SCORING.chainMax, Math.max(1, world.chain));
    },

    windAt(atTime) {
      const cycle = (Math.PI * 2) / world.params.windCycle;
      return Math.sin(atTime * cycle + world.windPhase) * world.params.windAmp;
    },

    start() {
      world.state = 'playing';
      world.score = 0;
      world.hull = SCORING.startingHull;
      world.wave = 1;
      world.params = waveParams(1);
      world.waveTime = 0;
      world.chain = 0;
      world.bestChain = 0;
      world.shardsCaught = 0;
      world.grazes = 0;
      world.entities = [];
      world.particles = [];
      world.floaters = [];
      world.lastHit = null;
      world.spawnTimer = 0.6;
      world.drone.x = DRONE.startX;
      world.drone.y = DRONE.startY;
      world.drone.invulnerable = 0;
      world.drone.netFlash = 0;
      world.drone.frenzy = false;
      world.hitstop = 0;
      world.shake = 0;
      world.hitFlash = 0;
      world.showBanner('WAVE 1', 'Catch the shards - dodge the slag', TIMING.waveBannerSeconds);
      world.events.push({ type: 'wave', shower: false });
    },

    showBanner(text, sub, seconds) {
      world.banner = { text, sub, until: world.time + seconds };
    },

    addEntity(kind, x, y, vy) {
      const entity = {
        kind,
        x,
        y,
        vx: 0,
        vy,
        spinPhase: rng.range(0, Math.PI * 2),
        grazed: false,
        settled: false,
      };
      world.entities.push(entity);
      return entity;
    },

    spawnOne() {
      const params = world.params;
      const roll = rng.next();
      let kind = 'shard';
      if (roll < params.slagShare) kind = 'slag';
      else if (roll < params.slagShare + params.goldShare) kind = 'gold';
      const x = rng.range(56, VIEW.width - 56);
      const vy = params.fallSpeed * rng.range(0.92, 1.1);
      world.addEntity(kind, x, -26, vy);
      world.spawnTimer = params.spawnEvery * rng.range(0.65, 1.35);
    },

    burst(x, y, color, count) {
      for (let i = 0; i < count; i += 1) {
        const angle = rng.range(0, Math.PI * 2);
        const speed = rng.range(40, 190);
        world.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          life: rng.range(0.3, 0.65),
          maxLife: 0.65,
          color,
          size: rng.range(2, 4.5),
        });
      }
    },

    floatText(x, y, text, color) {
      world.floaters.push({ x, y, text, color, life: 0.95 });
    },

    update(dt, steer) {
      world.time += dt;
      updateParticles(world, dt);
      if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
      if (world.hitFlash > 0) world.hitFlash = Math.max(0, world.hitFlash - dt * 1.8);
      if (world.state !== 'playing') return;

      // Hitstop: for a beat after a slag hit nothing moves but the
      // clock, so the eye has time to read exactly what killed a hull.
      if (world.hitstop > 0) {
        world.hitstop -= dt;
        return;
      }

      moveDrone(world, dt, steer);
      if (world.drone.invulnerable > 0) world.drone.invulnerable -= dt;
      if (world.drone.netFlash > 0) world.drone.netFlash = Math.max(0, world.drone.netFlash - dt * 3);
      world.drone.frenzy = world.multiplier() >= SCORING.chainMax;

      world.waveTime += dt;
      if (world.waveTime >= world.params.waveSeconds) advanceWave(world);

      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) world.spawnOne();

      stepEntities(world, dt);
    },
  };

  return world;
}

function moveDrone(world, dt, steer) {
  const drone = world.drone;
  if (steer.pointerActive) {
    // The pointer is a target, chased at full speed in the same frame —
    // fast enough to feel instant, slow enough to stay physical.
    const dx = steer.pointerX - drone.x;
    const dy = steer.pointerY - drone.y;
    const dist = Math.hypot(dx, dy);
    const step = DRONE.speed * 1.6 * dt;
    if (dist > 2) {
      const travel = Math.min(dist, step);
      drone.x += (dx / dist) * travel;
      drone.y += (dy / dist) * travel;
    }
  } else {
    drone.x += steer.axisX * DRONE.speed * dt;
    drone.y += steer.axisY * DRONE.speed * 0.72 * dt;
  }
  drone.x = Math.max(DRONE.minX, Math.min(DRONE.maxX, drone.x));
  drone.y = Math.max(DRONE.minY, Math.min(DRONE.maxY, drone.y));
}

function advanceWave(world) {
  // Surviving a wave pays: the clear bonus lands with the banner, so
  // escalation is a reward the player watches arrive, not a menu.
  const cleared = world.wave;
  const bonus = cleared * SCORING.waveClearPerWave;
  world.score += bonus;
  world.wave += 1;
  world.params = waveParams(world.wave);
  world.waveTime = 0;
  world.spawnTimer = Math.min(world.spawnTimer, 0.3);
  if (world.params.shower) {
    world.showBanner(`WAVE ${world.wave} - METEOR SHOWER`, `Wave clear +${bonus} - gold shards pay double, hold your chain`, TIMING.waveBannerSeconds);
  } else {
    world.showBanner(`WAVE ${world.wave}`, `Wave clear +${bonus} - denser, faster, windier`, TIMING.waveBannerSeconds);
  }
  world.events.push({ type: 'wave', shower: world.params.shower });
}

function stepEntities(world, dt) {
  const drone = world.drone;
  const netY = drone.y + DRONE.netY;
  const wind = world.windAt(world.time);
  const survivors = [];

  for (const entity of world.entities) {
    entity.vx = wind * (entity.kind === 'slag' ? 0.55 : 1);
    entity.x += entity.vx * dt;
    entity.y += entity.vy * dt;
    if (entity.x < 24) entity.x = 24;
    if (entity.x > VIEW.width - 24) entity.x = VIEW.width - 24;

    const dx = Math.abs(entity.x - drone.x);

    if (entity.kind === 'slag') {
      if (handleSlag(world, entity, dx, netY)) continue;
    } else if (tryCatch(world, entity, dx, netY)) {
      continue;
    }

    if (entity.y > VIEW.floorY) {
      if (entity.kind !== 'slag' && world.chain > 0) {
        world.floatText(entity.x, VIEW.floorY - 26, 'CHAIN LOST', '#ff8a7a');
        world.events.push({ type: 'miss' });
      }
      if (entity.kind !== 'slag') world.chain = 0;
      continue;
    }
    survivors.push(entity);
  }
  world.entities = survivors;
}

// Returns true when the shard was caught (and should leave the field).
function tryCatch(world, entity, dx, netY) {
  if (Math.abs(entity.y - netY) > 17 || dx > DRONE.netHalfWidth + 9) return false;
  const multiplierBefore = world.multiplier();
  world.chain += 1;
  world.bestChain = Math.max(world.bestChain, world.chain);
  world.shardsCaught += 1;
  const base = entity.kind === 'gold' ? SCORING.goldBase : SCORING.shardBase;
  const gained = base * world.multiplier();
  world.score += gained;
  world.drone.netFlash = 1;
  world.burst(entity.x, netY, entity.kind === 'gold' ? '#ffd94a' : '#3fe7ff', world.drone.frenzy ? 20 : 12);
  world.floatText(entity.x, netY - 30, `+${gained}`, entity.kind === 'gold' ? '#ffd94a' : '#aef4ff');
  world.events.push({ type: entity.kind === 'gold' ? 'gold' : 'catch', chain: world.chain });
  // The moment the chain first tops out is an event of its own: the
  // STARFORGE frenzy gets its own sound and its own HUD badge.
  if (multiplierBefore < SCORING.chainMax && world.multiplier() >= SCORING.chainMax) {
    world.events.push({ type: 'frenzy' });
    world.floatText(world.drone.x, world.drone.y - 96, 'STARFORGE x8', '#fff3b0');
  }
  return true;
}

// Returns true when the slag leaves the field (a hit, or it burned past).
function handleSlag(world, entity, dx, netY) {
  const drone = world.drone;
  const inHitZone = dx <= DRONE.netHalfWidth - 2 && entity.y > netY - 12 && entity.y < drone.y + 22;

  if (inHitZone && drone.invulnerable <= 0) {
    world.hull -= 1;
    world.chain = 0;
    drone.frenzy = false;
    // The culprit is marked and the world holds still for a beat, so
    // every lost hull has a visible, nameable cause.
    world.lastHit = { x: entity.x, y: entity.y, at: world.time };
    world.hitstop = TIMING.hitstopSeconds;
    world.shake = TIMING.shakeHit;
    world.hitFlash = 1;
    drone.invulnerable = DRONE.invulnerableSeconds;
    world.burst(entity.x, entity.y, '#ff5147', 18);
    world.showBanner('SLAG HIT', `Hull ${Math.max(world.hull, 0)}/${SCORING.startingHull} - the glowing slag got through`, TIMING.hitBannerSeconds);
    world.events.push({ type: 'hit', hull: world.hull });
    if (world.hull <= 0) {
      world.state = 'over';
      world.events.push({ type: 'gameover' });
    }
    return true;
  }
  if (inHitZone && drone.invulnerable > 0) return true; // burns up on the shield

  // Graze: the slag slips past the drone's level, close but untouched.
  // The pay scales with the chain that was at stake (see config.js).
  if (!entity.grazed && entity.y > drone.y + 26) {
    entity.grazed = true;
    const gap = dx - (DRONE.netHalfWidth - 2);
    if (gap > 0 && gap <= DRONE.grazeDistance) {
      const gained = SCORING.grazeBonus * world.multiplier();
      world.score += gained;
      world.grazes += 1;
      world.shake = Math.max(world.shake, TIMING.shakeGraze);
      world.floatText(drone.x, drone.y - 74, `GRAZE +${gained}`, '#ffe14a');
      world.events.push({ type: 'graze', chain: world.chain });
    }
  }
  return false;
}

function updateParticles(world, dt) {
  const alive = [];
  for (const particle of world.particles) {
    particle.life -= dt;
    if (particle.life <= 0) continue;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 260 * dt;
    alive.push(particle);
  }
  world.particles = alive;

  const texts = [];
  for (const floater of world.floaters) {
    floater.life -= dt;
    floater.y -= 44 * dt;
    if (floater.life > 0) texts.push(floater);
  }
  world.floaters = texts;
}
