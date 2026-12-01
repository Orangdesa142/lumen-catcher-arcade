// Lumen Catcher — the hand-in program (Node 22, standard library only).
//
// The playable game lives in this directory's game/ folder: plain static files
// a desktop browser opens offline (game/index.html plus its ES modules, no
// libraries, no network). This program is the courier: it copies game/ and
// screenshots/ into the output directory and asks the vendored make.fun
// library to write /output/dossier.json, the summary the judge reads. Keep 3
// or 4 PNG or JPEG screenshots in screenshots/ — the first by name is the
// cover — then run it.
//
// Play it locally first with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// Caps mirroring the scorer's own: only text_max_bytes changes the bytes; the
// rest refuse an entry the scorer would refuse anyway (at most 4 screenshots
// and 256 KiB each; at most 993 files and 48 MiB under game/, and no path
// under game/ longer than 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first thing it refuses; spell out every
  // refusal instead, each with the path and the cap it breaks, and exit 1.
  // The grader keeps a run's output from you, so a local run (above) is the
  // place to read this before you submit.
  console.error(describeFailure(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal reporting: every refusal buildDossier would make, one line each ----

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function listDir(path: string, shown: string, problems: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    problems.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

/** Walk `dir`/`root` the way buildDossier walks it and collect every refusal:
 * a cap (`dossier cap:`) naming the path over it and what was measured, or
 * another rule a file breaks (`dossier:`). Only directory listings and each
 * screenshot's first 8 bytes are read. */
function findProblems(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const problems: string[] = [];
  const treeDir = join(dir, root);
  const limit = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const maxEntries = limit('max_files') ?? Infinity;
  const maxTreeBytes = limit('max_bytes') ?? Infinity;
  const maxPathBytes = limit('path_max_bytes') ?? GAME_PATH_MAX_BYTES;

  if (!isDir(treeDir)) {
    problems.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  } else {
    const files: { path: string; bytes: number }[] = [];
    const dirs: string[] = [];
    const overlong: string[] = [];
    const perTop = new Map<string, number>();
    let entries = 0;
    const queue = [''];
    while (queue.length > 0) {
      const rel = queue.shift()!;
      const shown = rel === '' ? `${root}/` : `${root}/${rel}/`;
      for (const e of listDir(rel === '' ? treeDir : join(treeDir, rel), shown, problems)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > maxPathBytes) overlong.push(`dossier cap: ${root}/${path} is a path of ${fmt(pathBytes)} bytes (max ${fmt(maxPathBytes)})`);
        entries++;
        const top = path.split('/')[0]!;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) {
          dirs.push(path);
          queue.push(path);
        } else if (st.isFile()) files.push({ path, bytes: st.size });
        else problems.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
      }
    }
    problems.push(...overlong.slice(0, 5));
    if (overlong.length > 5) problems.push(`dossier cap: ... and ${fmt(overlong.length - 5)} more paths under ${root}/ over ${fmt(maxPathBytes)} bytes`);
    if (entries > maxEntries) {
      const busiest = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `${root}/${top}/ (${fmt(count)})`);
      problems.push(`dossier cap: ${root}/ has ${fmt(entries)} files and directories (max ${fmt(maxEntries)})${busiest.length > 0 ? `; the most in ${busiest.join(', ')}` : ''}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxTreeBytes) {
      const biggest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${fmt(f.bytes)} bytes)`);
      problems.push(`dossier cap: ${root}/'s files come to ${fmt(total)} bytes (max ${fmt(maxTreeBytes)}); the largest: ${biggest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (dirs.includes('index.html')) problems.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (index === undefined) problems.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: ${root}/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: its plain files whose names do not start with '.', in name
  // order, as buildDossier reads them.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = listDir(shotsDir, 'screenshots/', problems)
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) problems.push(`dossier cap: screenshots/${name} is ${fmt(bytes)} bytes (max ${fmt(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return problems;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal
 * findProblems finds, then buildDossier's own words. */
function describeFailure(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let problems: string[] = [];
  try {
    problems = findProblems(dir, root, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still
    // name what it refused.
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length === 1 ? '1 reason' : `${problems.length} reasons`}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
