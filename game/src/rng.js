// rng.js — a small seeded random source (mulberry32).
//
// Every random choice in the game — spawns, wind gusts, the starfield —
// comes from one of these, never from Math.random. A seed therefore
// replays a run exactly, which is what makes the screenshot states and
// the scripted autopilot proof deterministic.

export function createRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range(min, max) {
      return min + (max - min) * next();
    },
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    chance(probability) {
      return next() < probability;
    },
  };
}

// Turn a short text seed ("7", "play", a ?seed= value) into a number, so
// a screenshot URL names its own replay.
export function seedFromText(text) {
  const raw = String(text ?? '7');
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
