# STARFORGE SALVAGE

Catch the star-metal, dodge the slag. An original arcade game built for
[make.fun — Make the best arcade game](https://make.fun/c/best-arcade-game-20261201-2000).

![Competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/Klowor2002/best-arcade-game-20261201-2000/rank.svg)
![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/Klowor2002/best-arcade-game-20261201-2000/reward.svg)

Competition page: https://make.fun/c/best-arcade-game-20261201-2000

## The game

You pilot a salvage drone in a debris storm above a dying star. One rule,
learned in ten seconds: steer the drone so the falling **star-metal shards**
land in your glowing cargo net — and keep the **red-hot slag** away from
your hull.

- Every shard caught scores. Consecutive catches build a **CHAIN**
  multiplier, up to ×8 — at ×8 the drone enters **STARFORGE frenzy**:
  the net burns white-gold and a gold badge takes over the HUD.
  A shard that slips past breaks the chain.
- Graze a slag — pass within a hair without touching — for
  **+25 × your chain multiplier** and your chain survives. Touch one
  and you lose 1 of your 3 hulls; the slag that did it leaves a scorch
  mark, so every death has a visible cause.
- Surviving a wave pays a **wave-clear bonus** of 50 × the wave, and a
  progress bar under the HUD counts the wave down.
- Each wave falls denser and faster, and crosswind gusts bend the fall.
  Every 5th wave is a **METEOR SHOWER**: a dense, fast field of
  double-value gold shards with comet trails, under a rain of gold
  streaks.
- Game over shows your final score, best chain, wave reached and shards
  salvaged. Press **R** (or click) to fly again instantly.

## Controls

- **Arrow keys / WASD** — steer the drone
- **Mouse** — the drone follows your pointer
- **R / click / Enter** — start, restart
- **P** — pause · **M** — mute

## Play it

No build step, no network: the game is plain static files under `game/`.

```sh
node serve.ts          # then open http://localhost:8080
```

Or serve `game/` with any static file server and open `index.html`.
All art is drawn in canvas code and all sound is synthesised with
WebAudio — there are no asset files and the game makes zero network
requests.

Deterministic screenshot states are available for review, for example
`game/index.html?shot=play&seed=7` (see `shots.json`).

## Hand-in

`main.ts` is the make.fun program/v1 hand-in (Node 22, standard library
only). It copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored `buildDossier`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning, palette, wave table
- `game/src/rng.js` — seeded deterministic random
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/sprites.js` — all canvas art
- `game/src/world.js` — spawning, physics, chain, collisions, waves
- `game/src/render.js` — drawing and HUD
- `game/src/shots.js` — deterministic screenshot states
- `game/src/main.js` — fixed-step loop and screen flow
- `screenshots/` — real renders of the game itself
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
