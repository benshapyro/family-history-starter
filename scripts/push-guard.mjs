// Git runs this before every push, once setup.mjs has switched it on. It stops a family being sent to a place that strangers can see.
import { readFileSync } from 'node:fs';
import { root } from './lib/family.mjs';
import { mayPush } from './lib/push.mjs';
const { ok, say } = await mayPush({ root, url: process.argv[3] || '', refs: readFileSync(0, 'utf8') });
if (say) console.error('\n' + say + '\n');
process.exitCode = ok ? 0 : 1;
