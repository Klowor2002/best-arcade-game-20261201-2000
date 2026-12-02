// shots.js — deterministic screenshot states, reached with ?shot=.
//
// A screenshot must be a real render of the game's own code, so each
// state below is built through the same world and renderer as live
// play: it seeds the world, places the drone and the falling field by
// hand, sets the score / hull / wave / chain the scene tells, and lets
// render.js draw it. No image is edited or composited, ever.
//
//   ?shot=title   the cover: title screen over a live field
//   ?shot=play    mid-wave: chain x5, a slag grazed at close range
//   ?shot=shower  a meteor shower wave, dense with gold shards
//   ?shot=over    game over: final score, wave, best chain, shards

import { waveParams } from './config.js';

function place(world, kind, x, y) {
  return world.addEntity(kind, x, y, world.params.fallSpeed);
}

function baseWorld(world, { score, hull, wave, chain, bestChain, shardsCaught, grazes, time }) {
  world.score = score;
  world.hull = hull;
  world.wave = wave;
  world.params = waveParams(wave);
  world.chain = chain;
  world.bestChain = bestChain;
  world.shardsCaught = shardsCaught;
  world.grazes = grazes;
  world.time = time;
  world.entities = [];
  world.particles = [];
  world.floaters = [];
  world.banner = null;
}

export function applyShotState(world, name) {
  switch (name) {
    case 'title': {
      baseWorld(world, { score: 0, hull: 3, wave: 1, chain: 0, bestChain: 0, shardsCaught: 0, grazes: 0, time: 2.6 });
      world.state = 'ready';
      world.drone.x = 640;
      world.drone.y = 618;
      place(world, 'shard', 300, 150);
      place(world, 'shard', 470, 300);
      place(world, 'shard', 820, 190);
      place(world, 'shard', 980, 360);
      place(world, 'gold', 700, 96);
      place(world, 'slag', 180, 420);
      place(world, 'slag', 1080, 140);
      return true;
    }
    case 'play': {
      baseWorld(world, { score: 1240, hull: 2, wave: 3, chain: 5, bestChain: 6, shardsCaught: 31, grazes: 4, time: 42 });
      world.state = 'playing';
      world.waveTime = 7;
      world.drone.x = 520;
      world.drone.y = 618;
      world.drone.netFlash = 0.7;
      world.showBanner('WAVE 3', 'Denser, faster, windier', 30);
      // One shard a breath above the net, dead centre: the catch.
      place(world, 'shard', 520, 520);
      place(world, 'shard', 300, 210);
      place(world, 'shard', 760, 330);
      place(world, 'shard', 980, 140);
      place(world, 'gold', 880, 470);
      // The slag the whole scene is about: close beside the drone,
      // level with it, not touching — a graze in progress.
      place(world, 'slag', 622, 566);
      place(world, 'slag', 240, 300);
      place(world, 'slag', 1120, 420);
      world.floatText(520, 500, '+250', '#aef4ff');
      world.floatText(640, 500, 'GRAZE +125', '#ffe14a');
      return true;
    }
    case 'shower': {
      baseWorld(world, { score: 2875, hull: 2, wave: 5, chain: 7, bestChain: 8, shardsCaught: 58, grazes: 7, time: 96 });
      world.state = 'playing';
      world.waveTime = 10;
      world.drone.x = 660;
      world.drone.y = 624;
      world.drone.netFlash = 0.5;
      world.showBanner('WAVE 5 - METEOR SHOWER', 'Gold shards pay double - hold your chain', 30);
      const field = [
        ['gold', 140, 120], ['shard', 230, 300], ['gold', 330, 180],
        ['slag', 420, 90], ['gold', 500, 380], ['shard', 560, 150],
        ['gold', 660, 300], ['slag', 740, 180], ['gold', 820, 90],
        ['shard', 900, 330], ['gold', 990, 210], ['slag', 1060, 430],
        ['gold', 1140, 140], ['shard', 1180, 360], ['gold', 660, 500],
        ['shard', 380, 470], ['slag', 180, 520], ['gold', 1020, 520],
      ];
      for (const [kind, x, y] of field) place(world, kind, x, y);
      world.floatText(660, 480, '+800', '#ffd94a');
      return true;
    }
    case 'over': {
      baseWorld(world, { score: 3410, hull: 0, wave: 6, chain: 0, bestChain: 8, shardsCaught: 86, grazes: 9, time: 131 });
      world.state = 'over';
      world.drone.x = 640;
      world.drone.y = 640;
      place(world, 'shard', 220, 180);
      place(world, 'shard', 1060, 260);
      place(world, 'slag', 320, 470);
      place(world, 'slag', 980, 90);
      place(world, 'gold', 1140, 480);
      return true;
    }
    default:
      return false;
  }
}

export const SHOT_NAMES = ['title', 'play', 'shower', 'over'];
