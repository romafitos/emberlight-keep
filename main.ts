// Emberlight Keep — entrypoint for the make.fun program/v1 harness.
// Copies game/ + screenshots/ into the output directory and writes
// /output/dossier.json with the kit's own buildDossier. Node 22 stdlib
// only, no network. Every path resolves from import.meta.url, never from
// the working directory, so the grader can run it from anywhere.
// The output directory itself is never removed, renamed or chmodded:
// in the grader it is a root-owned mount point and the program runs as
// uid 65534, so only its contents are cleared and dossier.json is always
// written as a new file, never over a read-only copy.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || process.argv[2] || 'out');

function copyTree(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    const to = join(dest, name);
    const st = statSync(from);
    if (st.isDirectory()) copyTree(from, to);
    else if (st.isFile()) cpSync(from, to);
  }
}

const gameSrc = join(root, 'game');
const shotsSrc = join(root, 'screenshots');
if (!existsSync(gameSrc)) throw new Error('game/ not found next to main.ts');
if (!existsSync(shotsSrc)) throw new Error('screenshots/ not found next to main.ts');
// Clear only the CONTENTS of the output dir, never the dir itself: in the
// grader /output is a root-owned mount point and uid 65534 may not
// remove/rename/recreate/chmod it (rmSync on the dir itself dies EPERM).
mkdirSync(outDir, { recursive: true });
for (const name of readdirSync(outDir)) {
  rmSync(join(outDir, name), { recursive: true, force: true });
}
copyTree(gameSrc, join(outDir, 'game'));
copyTree(shotsSrc, join(outDir, 'screenshots'));

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
if (dossier.length > 1572864) throw new Error('dossier.json over 1.5 MiB: ' + dossier.length);
console.log('wrote ' + join(outDir, 'dossier.json') + ' (' + dossier.length + ' bytes)');
