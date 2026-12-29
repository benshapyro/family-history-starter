// Gets a fresh copy ready. Usage: node scripts/setup.mjs
// It is safe to run again. It notes what the starter looked like, so that an update can tell which files you changed, and switches on the check that git runs before every push.
import { join } from 'node:path';
import { root, hasPeople } from './lib/family.mjs';
import { arrived, guard, noteArrival, prints, switchOn } from './lib/starter.mjs';

if (arrived(root)) console.log('Already noted what the starter looked like when it arrived.');
else if (hasPeople(join(root, 'family'))) console.log('This copy was already in use, so there is no note of what the starter looked like when it arrived. An update will list every file that differs, and cannot say which of them you changed.');
else { noteArrival(root, prints(root)); console.log('Noted what the starter looks like now, for later updates.'); }

const at = guard(root), off = why => { console.log('NOT ON: the check before a push. ' + why); process.exit(2); };
if (at === 'none') off('There is no git history here yet. Run "git init", then this again. Without git there is nothing to push, so this can wait.');
if (at === 'inside') off('This folder is inside a bigger git project, and its settings are not ours to change. Run "git init" here to give the family a history of its own, then this again.');
if (!switchOn(root)) off('It could not be switched on.');
console.log('ON: git will refuse to push your family anywhere that strangers can see. Any checks this computer already had still run.');
