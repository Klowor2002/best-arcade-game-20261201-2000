// config.js — STARFORGE SALVAGE tuning, palette and wave table.
//
// The whole look is decided here, before any drawing code runs: a deep
// violet starfield under a dying orange star, a teal salvage drone with
// an amber cargo net, bright cyan star-metal shards, gold shards in the
// showers, and slag that glows ember red. High contrast is the point —
// the eye must land on the nearest slag first, every time.

export const VIEW = {
  width: 1280,
  height: 720,
  hudTop: 64, // height of the HUD band at the top of the screen
  floorY: 700, // a shard that falls past this line is missed
};

export const PALETTE = {
  skyTop: '#1c0b38',
  skyBottom: '#0a0518',
  starDim: '#8d7fc9',
  starBright: '#f4efff',
  dyingStarCore: '#ffd9a0',
  dyingStarMid: '#ff8a3c',
  dyingStarHalo: 'rgba(255, 110, 40, 0.16)',
  droneBody: '#17d8bd',
  droneDark: '#0b7d6e',
  droneCockpit: '#d9fff8',
  netAmber: '#ffb020',
  netGlow: 'rgba(255, 176, 32, 0.35)',
  shardCyan: '#3fe7ff',
  shardCore: '#e8fbff',
  shardGold: '#ffd94a',
  shardGoldCore: '#fff6d8',
  slagRed: '#ff3b2f',
  slagOrange: '#ff7a29',
  slagCore: '#ffc46b',
  hullFull: '#17d8bd',
  hullEmpty: '#5a2b3d',
  textMain: '#f6f2ff',
  textDim: '#b7a8e8',
  chainHot: '#ffe14a',
  bannerBg: 'rgba(10, 5, 24, 0.72)',
  panelBg: 'rgba(12, 6, 28, 0.82)',
  danger: '#ff5147',
};

export const DRONE = {
  startX: 640,
  startY: 618,
  minX: 70,
  maxX: 1210,
  minY: 500,
  maxY: 664,
  speed: 640, // px per second, keyboard steering
  netHalfWidth: 58, // the cargo net catches across this span
  netY: -34, // net line, relative to the drone centre
  bodyHalfWidth: 34,
  bodyHalfHeight: 22,
  grazeDistance: 52, // slag passing this close (but not touching) grazes
  invulnerableSeconds: 1.4,
};

export const SCORING = {
  shardBase: 50,
  goldBase: 100,
  // A graze pays the base times the live chain multiplier: hugging a
  // slag at chain x8 pays 200, at x1 only 25. Risk is priced by how
  // much chain you stand to lose, which is what makes it worth taking.
  grazeBonus: 25,
  waveClearPerWave: 50, // surviving a wave pays 50 x the wave cleared
  chainMax: 8,
  startingHull: 3,
};

export const TIMING = {
  fixedStep: 1 / 60,
  waveBannerSeconds: 2.2,
  hitBannerSeconds: 1.6,
  hitstopSeconds: 0.12, // the world freezes for a beat when slag lands
  shakeHit: 7, // px of screen shake on a hull hit
  shakeGraze: 3, // px of screen shake on a graze — felt, not seen as error
};

// Wave table: wave N lasts waveSeconds, spawns a falling object every
// spawnEvery seconds (jittered by the seeded RNG), and the fall speed,
// slag share and crosswind all climb with N. Every 5th wave is a meteor
// shower: much denser, faster, and rich in gold shards.
export function waveParams(wave) {
  const shower = wave % 5 === 0;
  const tier = Math.min(wave - 1, 14);
  return {
    wave,
    shower,
    waveSeconds: shower ? 20 : 18,
    spawnEvery: shower ? 0.34 : Math.max(0.42, 0.88 - tier * 0.045),
    fallSpeed: (shower ? 265 : 185) + tier * 13,
    slagShare: shower ? 0.3 : Math.min(0.42, 0.24 + tier * 0.016),
    goldShare: shower ? 0.42 : 0.07,
    windAmp: 26 + tier * 6 + (shower ? 18 : 0), // px per second of drift
    windCycle: Math.max(2.6, 5.2 - tier * 0.22), // seconds per gust swing
  };
}
