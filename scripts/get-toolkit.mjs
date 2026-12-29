// Downloads Matt Prusak's research toolkit (MIT licence) into toolkit/, at the version this starter was written against. It is optional, and nothing in it is run.
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { root } from './lib/family.mjs';
const VERSION = '7c061e9653ec85a68ac71b0d918e90ccfafd393c', to = join(root, 'toolkit', 'autoresearch-genealogy'), pack = join(root, 'toolkit', 'download.tar.gz');
if (existsSync(to)) { console.log('Already here: ' + to); process.exit(0); }
const r = await fetch('https://codeload.github.com/mattprusak/autoresearch-genealogy/tar.gz/' + VERSION).catch(e => ({ ok: false, status: e.message }));
if (!r.ok) { console.error('Could not download it (' + r.status + '). You can carry on without it, or look at https://github.com/mattprusak/autoresearch-genealogy'); process.exit(1); }
mkdirSync(to, { recursive: true }); writeFileSync(pack, Buffer.from(await r.arrayBuffer()));
execFileSync('tar', ['-xzf', pack, '-C', to, '--strip-components', '1']); rmSync(pack);
console.log('Downloaded to ' + to + '\nStart with its README.md. The rules in AGENTS.md here come first wherever the two differ.');
