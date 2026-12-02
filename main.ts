// STARFORGE SALVAGE — make.fun program/v1 hand-in.
//
// The game itself is the static site in game/ (no build step, no network).
// This program is what the grader runs: it stages game/ and screenshots/
// into the output directory and writes dossier.json there with the
// vendored buildDossier, so the dossier on disk is exactly the bytes the
// sealed scorer will rebuild and compare against.
//
// Run it the way the grader does:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// MAKEFUN_OUTPUT_DIR stands in for /output outside the grader container.
// Node 22 standard library only; nothing is installed before this runs.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces for this competition. buildDossier takes
// text_max_bytes as the one value that shapes its output bytes; the rest
// make this program refuse, locally and loudly, an entry the scorer
// would refuse anyway (too many or too heavy screenshots, an oversized
// game tree, a path that is too long).
const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

function stageDirectory(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

function screenshotProblems(): string[] {
  const dir = join(outputDir, 'screenshots');
  const problems: string[] = [];
  let names: string[] = [];
  try {
    names = readdirSync(dir).filter((name) => !name.startsWith('.')).sort();
  } catch {
    return ['screenshots/ cannot be read after staging'];
  }
  if (names.length < 3 || names.length > caps.screenshots.max) {
    problems.push(`screenshots/ holds ${names.length} files, the gate wants 3 or 4`);
  }
  for (const name of names) {
    const bytes = statSync(join(dir, name)).size;
    if (bytes > caps.screenshots.max_bytes) {
      problems.push(`screenshots/${name} is ${bytes} bytes, over the 262144 byte cap`);
    }
  }
  return problems;
}

mkdirSync(outputDir, { recursive: true });
stageDirectory('game');
stageDirectory('screenshots');

const problems = screenshotProblems();
if (problems.length > 0) {
  for (const problem of problems) console.error(`main.ts: ${problem}`);
  process.exitCode = 1;
} else {
  try {
    const dossier = buildDossier(outputDir, caps);
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
