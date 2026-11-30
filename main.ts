// Lullock — hand-in program.
//
// What this file does, in plain terms: the repository beside it holds a
// finished browser game (game/) and its screenshots (screenshots/). The
// grader gives us a blank, writable output folder; our whole job is to
// move the two folders into it untouched and then stamp the folder with
// a dossier.json produced by the house library in vendor/. The grader
// rebuilds that dossier from the same folders and compares bytes, so the
// copy must be exact and the caps below must match the house gate.
//
// Runtime contract (from the bounty's RULES.txt):
//   * Node 22, standard library only, no install step, no network.
//   * The repository is read-only for us; the output folder is writable.
//   * MAKEFUN_OUTPUT_DIR, when set, stands in for the grader's /output.
//   * MAKEFUN_BOT_DIR, when set, names the repository folder; otherwise
//     the repository is wherever this file itself lives.

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The house gate's caps for this bounty family. Of these, only
// text_max_bytes can change the dossier's bytes; the rest exist so that
// an oversized hand-in fails here with the same refusal the grader
// would give, instead of failing silently later.
const GATE_CAPS = {
  text_max_bytes: 163_840, // 160 KiB of source text in the dossier
  screenshots: { max: 4, max_bytes: 262_144 }, // up to 4 shots, 256 KiB each
  game_max_files: 993, // grader counts /output entries; these leave room
  game_max_bytes: 50_331_648, // 48 MiB across the whole game tree
  game_path_max_bytes: 1_000, // longest allowed path, in UTF-8 bytes
};

// Where the repository sits: the explicit bot dir wins, else this file's
// own folder (main.ts lives at the repository root by construction).
function repoDir(): string {
  const fromEnv = process.env.MAKEFUN_BOT_DIR;
  if (fromEnv) return fromEnv;
  return dirname(fileURLToPath(import.meta.url));
}

// Where the hand-in goes: the explicit output dir wins, else /output.
function outDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
}

// Copy one named folder from the repository into the output folder.
// A missing or non-folder source is a hard error: handing in half an
// entry would only produce an invalid dossier downstream.
function shipFolder(repo: string, out: string, name: string): void {
  const src = join(repo, name);
  if (!existsSync(src) || !statSync(src).isDirectory()) {
    throw new Error(`hand-in aborted: ${src} is not a directory`);
  }
  cpSync(src, join(out, name), { recursive: true });
  console.log(`copied ${name}/ -> ${join(out, name)}`);
}

function main(): void {
  const repo = repoDir();
  const out = outDir();

  // The grader hands us the output folder already made, but locally it
  // may not exist yet; creating it unconditionally keeps both paths
  // behaving the same.
  mkdirSync(out, { recursive: true });

  shipFolder(repo, out, 'game');
  shipFolder(repo, out, 'screenshots');

  // The dossier describes the output folder as handed in — game/ and
  // screenshots/ as they now sit in `out`, not as they sit in the repo.
  const dossier = buildDossier(out, GATE_CAPS);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`wrote dossier.json (${dossier.byteLength} bytes)`);
}

try {
  main();
} catch (err) {
  // Any refusal from the library or the filesystem lands here; exit
  // non-zero so the run is scored as the failure it is.
  console.error(`main.ts: ${(err as Error).message}`);
  process.exit(1);
}
