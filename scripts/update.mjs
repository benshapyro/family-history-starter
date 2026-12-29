// Brings in a newer version of the starter. It never touches family/.
// Usage: node scripts/update.mjs                  downloads the newest version and lists what would change
//        node scripts/update.mjs FOLDER_OR_ZIP    the same, for a version you already have
//        node scripts/update.mjs FOLDER --yes     goes ahead. It copies everything here, your family too, into backups/ first
import { constants, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { dirname, join, relative, resolve } from 'node:path';
import { root, hasPeople } from './lib/family.mjs';
import { arrived, guard, noteArrival, print, prints, switchOn } from './lib/starter.mjs';

const ADDRESS = 'https://codeload.github.com/benshapyro/family-history-starter/zip/refs/heads/main', bin = join(root, 'toolkit');
const args = process.argv.slice(2), go = args.includes('--yes'), given = args.find(a => !a.startsWith('--')), stop = s => { console.error(s); process.exit(1); };
const odd = args.find(a => a.startsWith('--') && a !== '--yes'); if (odd) stop('There is no option called ' + odd + '.');
if (go && !given) stop('Look at the list first: run "node scripts/update.mjs" on its own. It says what to type to go ahead with exactly that version.');

/* ---------- The newer version ---------- */
function unpack(zip) {
  mkdirSync(bin, { recursive: true }); const to = mkdtempSync(join(bin, 'newer-starter-'));
  for (const [tool, a] of [['unzip', ['-q', zip, '-d', to]], ['tar', ['-xf', zip, '-C', to]]]) try { execFileSync(tool, a, { stdio: 'ignore' }); return to; } catch { /* try the next */ }
  rmSync(to, { recursive: true, force: true }); return stop('Could not unpack ' + zip + '. Unpack it yourself, and give the folder instead.');
}
let from;
if (given) { from = resolve(given); if (!existsSync(from)) stop('There is nothing at ' + from); if (statSync(from).isFile()) from = unpack(from); }
else {
  const r = await fetch(ADDRESS).catch(e => ({ ok: false, status: e.message })); if (!r.ok) stop('Could not download the newest version (' + r.status + '). Nothing was changed.');
  mkdirSync(bin, { recursive: true }); const zip = join(bin, 'newer-starter.zip'); writeFileSync(zip, Buffer.from(await r.arrayBuffer())); from = unpack(zip); rmSync(zip);
}
const isStarter = d => ['AGENTS.md', 'scripts/build.mjs', 'src/index.html', 'family/family.json'].every(f => existsSync(join(d, f)));
if (!isStarter(from)) { const inner = readdirSync(from).map(n => join(from, n)).filter(d => statSync(d).isDirectory() && isStarter(d)); if (inner.length !== 1) stop(from + ' does not look like a copy of the starter. Nothing was changed.'); from = inner[0]; }
if (realpathSync.native(from) === realpathSync.native(root)) stop('That is this folder. Give the folder that holds the newer version.');
if (hasPeople(join(from, 'family'))) stop('That copy has a family in it, so it is not a clean starter. Nothing was changed.');

/* ---------- Is it newer? ---------- */
const news = d => { const f = join(d, 'docs', 'whats-new.md'); return existsSync(f) ? readFileSync(f, 'utf8').split(/^(?=## )/m).flatMap(t => { const m = t.match(/^## Version (\d+)/); return m ? [{ n: +m[1], text: t.replace(/^## /, '').trim() }] : []; }) : []; }, newest = l => Math.max(0, ...l.map(x => x.n));
const have = newest(news(root)), offered = news(from), got = newest(offered);
if (got < have) { console.log('You have version ' + have + ', which is newer than the one there. There is nothing to bring in, and nothing was changed.'); process.exit(0); }

/* ---------- What would change ---------- */
const before = arrived(root), now = prints(root), next = prints(from), noExample = !existsSync(join(root, 'example')), sample = f => noExample && f.startsWith('example/');
for (const f of Object.keys(next)) if (sample(f)) delete next[f]; // you deleted the example, so it stays deleted
const added = Object.keys(next).filter(f => !(f in now)), changed = Object.keys(next).filter(f => f in now && now[f] !== next[f]), removed = Object.keys(before || {}).filter(f => f in now && !(f in next)), mine = before ? [...changed, ...removed].filter(f => before[f] !== now[f]) : [];
const odds = added.filter(f => existsSync(join(root, f))); if (odds.length) stop('These are links or folders here, not ordinary files, so they cannot be replaced. Nothing was changed:\n- ' + odds.join('\n- '));
if (!added.length && !changed.length && !removed.length) { console.log('You already have this version. There is nothing to change.'); process.exit(0); }
const show = (title, l) => l.length ? '\n\n' + title + ' (' + l.length + '):\n' + l.slice(0, 40).map(f => '- ' + f).join('\n') + (l.length > 40 ? '\n- and ' + (l.length - 40) + ' more' : '') : '';
const fresh = offered.filter(x => x.n > have); if (fresh.length && !go) console.log('What is new:\n\n' + fresh.map(x => x.text).join('\n\n') + '\n');
console.log((go ? 'Updating.' : 'Nothing has been changed yet. This is what would change.') + ' Your family/ folder is never touched.' + show('New', added) + show('Replaced', changed) + show('Taken away', removed));
if (mine.length) console.log(show('WARNING. You changed these yourself, and the update replaces your changes', mine) + '\nThe old ones are kept in backups/. Afterwards, compare the two and put back what you still want.');
else if (!before && changed.length) console.log('\nWARNING. There is no note of what the starter looked like when it arrived, so this cannot say which of the replaced files you changed yourself. The old ones are kept in backups/.');
const typed = relative(process.cwd(), from) || from;
if (!go) { console.log('\nTo go ahead with exactly this version:\n  node scripts/update.mjs ' + (/^[\w./-]+$/.test(typed) ? typed : JSON.stringify(typed)) + ' --yes'); process.exit(0); }

/* ---------- A copy first ---------- */
const day = join(root, 'backups', 'before-update-' + new Date().toISOString().slice(0, 10)); let keep = day; for (let i = 2; existsSync(keep); i++) keep = day + '-' + i;
const copy = (a, b) => { mkdirSync(dirname(b), { recursive: true }); copyFileSync(a, b, constants.COPYFILE_FICLONE); };
try {
  mkdirSync(keep, { recursive: true }); for (const [f, p] of Object.entries(now)) { copy(join(root, f), join(keep, f)); if (print(join(keep, f)) !== p) throw new Error(f + ' was not copied correctly'); }
  if (before) noteArrival(keep, before); cpSync(join(root, 'family'), join(keep, 'family'), { recursive: true, dereference: true, mode: constants.COPYFILE_FICLONE });
} catch (e) { stop('\nCould not make a copy first, so nothing was changed: ' + e.message); }
console.log('\nCopied everything to ' + keep);

/* ---------- The update ---------- */
try { for (const f of [...added, ...changed]) copy(join(from, f), join(root, f)); for (const f of removed) rmSync(join(root, f)); noteArrival(root, next); }
catch (e) { stop('\nThe update stopped part of the way: ' + e.message + '\nYour family is safe. Put the other files back from ' + keep); }
const on = guard(root) === 'on' && switchOn(root), r = spawnSync(process.execPath, [join(root, 'scripts', 'check.mjs'), '--no-browser'], { encoding: 'utf8' });
if (r.status) stop('\nUpdated, but the new version found a problem:\n' + (r.stdout + r.stderr).trim() + '\nYour family/ folder was not changed. To go back, copy everything except family/ from ' + keep);
console.log('Updated and checked. Now build the site and look at it. Read AGENTS.md again, because it may have changed.' + (on ? '' : '\nThe check before a push is not on. Run: node scripts/setup.mjs'));
