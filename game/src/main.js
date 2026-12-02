// main.js — the loop and the screen flow for STARFORGE SALVAGE.
//
// A fixed 60 Hz timestep steps the world (an accumulator takes whole
// steps out of each animation frame, so the game plays at the same
// speed on any display), render.js draws the result, and this file
// owns the transitions: title -> playing -> game over -> instant
// restart, plus pause and mute. Sound is triggered from the world's
// event queue, never from the simulation itself.
//
// With ?shot=<name>&seed=<n> the game renders one deterministic state
// (see shots.js) and stops: that is how the screenshots in the entry
// were taken, and anyone can reproduce them byte for byte.

import { TIMING, VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { seedFromText } from './rng.js';
import { createWorld } from './world.js';
import { makeStarfield } from './sprites.js';
import { drawGame, drawPausedBadge } from './render.js';
import { applyShotState } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedText = params.get('seed') ?? '7';
const shotName = params.get('shot');

const world = createWorld(seedFromText(`starforge-${seedText}`));
const stars = makeStarfield(world.rng, 170);
const audio = createAudio();
const input = createInput(canvas);

window.__STARFORGE__ = { world };

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function playEvents() {
  for (const event of world.events) {
    if (event.type === 'catch') audio.catchChime(event.chain);
    else if (event.type === 'gold') audio.goldChime(event.chain);
    else if (event.type === 'graze') audio.grazeTick(event.chain);
    else if (event.type === 'frenzy') audio.frenzyChime();
    else if (event.type === 'miss') audio.missDrop();
    else if (event.type === 'hit') audio.slagHit();
    else if (event.type === 'wave') audio.waveFanfare(event.shower);
    else if (event.type === 'gameover') {
      audio.gameOverSting();
      announce(`Game over. Final score ${world.score}, wave ${world.wave}, best chain ${world.bestChain}.`);
    }
  }
  world.events.length = 0;
}

if (shotName) {
  // One frozen, seeded frame: the screenshot state.
  if (applyShotState(world, shotName)) {
    drawGame(ctx, world, stars, world.time);
    window.__STARFORGE_READY__ = true;
  } else {
    drawGame(ctx, world, stars, 0);
    window.__STARFORGE_READY__ = true;
  }
} else {
  let last = performance.now();
  let accumulator = 0;
  let paused = false;

  const frame = (now) => {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;

    if (input.consumePause() && world.state === 'playing') paused = !paused;
    if (input.consumeMute()) {
      const muted = audio.toggleMuted();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (input.consumeStart()) {
      audio.unlock();
      if (world.state !== 'playing' || paused) {
        world.start();
        paused = false;
        announce('Salvage run started. Catch shards, dodge slag.');
      }
    }

    while (accumulator >= TIMING.fixedStep) {
      if (!paused) {
        world.update(TIMING.fixedStep, input);
        playEvents();
      }
      accumulator -= TIMING.fixedStep;
    }

    drawGame(ctx, world, stars, world.time);
    if (paused) drawPausedBadge(ctx);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
