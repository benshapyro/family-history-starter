// Downloads Matt Prusak's research toolkit (MIT licence) into toolkit/, at a fixed version, so that nothing new arrives unchecked. It is optional, and nothing in it is run.
// Run it again after an update: if the starter has moved to a newer version, it fetches that and keeps the old one beside it.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { root } from './lib/family.mjs';
const VERSION = 'ce3c31ac7698f0599c934dc757e8c7d42f0b6376', bin = join(root, 'toolkit'), to = join(bin, 'autoresearch-genealogy'), mark = join(bin, 'autoresearch-genealogy.version'), pack = join(bin, 'download.tar.gz'), fresh = join(bin, 'download');
const have = existsSync(to), at = existsSync(mark) ? readFileSync(mark, 'utf8').trim() : '';
if (have && at === VERSION) { console.log('Already here: ' + to); process.exit(0); }
const fail = why => { rmSync(pack, { force: true }); rmSync(fresh, { recursive: true, force: true }); console.error('Could not download it (' + why + '). ' + (have ? 'The one you have is still there.' : 'You can carry on without it, or look at https://github.com/mattprusak/autoresearch-genealogy')); process.exit(1); };
const r = await fetch('https://codeload.github.com/mattprusak/autoresearch-genealogy/tar.gz/' + VERSION).catch(e => ({ ok: false, status: e.message }));
if (!r.ok) fail(r.status);
let old = '';
try {
  rmSync(fresh, { recursive: true, force: true }); mkdirSync(fresh, { recursive: true }); writeFileSync(pack, Buffer.from(await r.arrayBuffer()));
  execFileSync('tar', ['-xzf', pack, '-C', fresh, '--strip-components', '1']); rmSync(pack);
  if (have) { old = to + '-old'; for (let i = 2; existsSync(old); i++) old = to + '-old-' + i; renameSync(to, old); }
  renameSync(fresh, to); writeFileSync(mark, VERSION + '\n');
} catch (e) { if (old && !existsSync(to)) renameSync(old, to); fail(e.message); }
console.log('Downloaded to ' + to + (old ? '\nThe one you had is now in ' + old + '. Delete it if you never changed it.' : '') + '\nStart with its README.md. The rules in AGENTS.md here come first wherever the two differ.');
