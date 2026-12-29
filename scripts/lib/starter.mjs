// Which files belong to the starter, and what they looked like when they arrived. setup.mjs, update.mjs and check.mjs use this.
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, lstatSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const RECORD = '.starter.json';
/* Never compared or replaced: the family, git's own folder, and anything built, downloaded or copied here. */
const LEAVE = new Set(['family', '.git', 'site', 'toolkit', 'backups', 'node_modules', RECORD]), LOCAL = /(^|\/)(\.env(\..*)?|\.ds_store|thumbs\.db)$/i;
export const print = path => createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 24);
export function starterFiles(folder, at = '') {
  return readdirSync(join(folder, at)).flatMap(n => { const f = at + n; if (LEAVE.has(f.split('/')[0].toLowerCase()) || LOCAL.test(f)) return []; const s = lstatSync(join(folder, f)); return s.isDirectory() ? starterFiles(folder, f + '/') : s.isFile() ? [f] : []; }).sort();
}
export const prints = folder => Object.fromEntries(starterFiles(folder).map(f => [f, print(join(folder, f))]));
/* The note of what arrived, as { file: fingerprint }, or null if there is none. */
export const arrived = root => { const f = join(root, RECORD); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).files : null; };
export const noteArrival = (root, files) => writeFileSync(join(root, RECORD), JSON.stringify({ about: 'What the starter looked like when it arrived. An update uses this to see which files you changed. Keep it.', files }, null, 1) + '\n');

/* ---------- The check before a push ---------- */
const ask = (root, ...a) => { try { return execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
/* none (no git history here), inside (this folder is part of a bigger one), off or on. */
export function guard(root) {
  const top = ask(root, 'rev-parse', '--show-toplevel'); if (!top) return 'none'; if (ask(root, 'rev-parse', '--show-prefix')) return 'inside'; // Git answers this itself, because Windows can write one folder two ways.
  return ask(root, 'config', '--get', 'core.hooksPath') === '.githooks' && existsSync(join(root, '.githooks', 'pre-push')) ? 'on' : 'off';
}
/* Ours is added after any setting that is already there. Git uses the last one, and ours passes on to the one before it. */
export function switchOn(root) {
  for (const f of readdirSync(join(root, '.githooks'))) if (f !== 'theirs') chmodSync(join(root, '.githooks', f), 0o755); // some unpackers lose this
  if (guard(root) === 'off') { ask(root, 'config', '--local', '--unset-all', 'core.hooksPath', '^\\.githooks$'); ask(root, 'config', '--local', '--add', 'core.hooksPath', '.githooks'); }
  return guard(root) === 'on';
}
