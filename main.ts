// Turkey Run — the entry's hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into the output
// directory and writes dossier.json, the summary the judge reads, with
// the vendored make.fun library. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it twice; both runs must write the same bytes.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(import.meta.dirname);
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Clear the output directory's CONTENTS, never the directory itself.
// In the grader's sandbox the output dir is a mount point the process
// cannot remove, so deleting it (rmSync on the dir) exits 1. Removing
// only what sits inside it is always safe.
function clearContents(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

// Copy a directory tree, files and subdirectories, creating the
// destination as needed.
function copyTree(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    const to = join(dest, name);
    if (statSync(from).isDirectory()) copyTree(from, to);
    else if (statSync(from).isFile()) cpSync(from, to);
  }
}

// The repository must hand in a game and at least three screenshots.
function checkInputs(gameDir, shotsDir) {
  if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository');
  if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing from the repository');
  const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
  if (shots.length < 3) throw new Error('screenshots/ needs at least 3 images');
}

function main() {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  checkInputs(gameDir, shotsDir);

  // Start clean, but never remove the output directory itself.
  clearContents(outputDir);
  mkdirSync(outputDir, { recursive: true });

  copyTree(gameDir, join(outputDir, 'game'));
  copyTree(shotsDir, join(outputDir, 'screenshots'));

  // buildDossier returns raw bytes: write them straight out, no
  // JSON.stringify (that would inflate the dossier many times over).
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log('Turkey Run handed in: game/, screenshots/ and dossier.json in ' + outputDir);
}

main();
