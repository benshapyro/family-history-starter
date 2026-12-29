// Refuses a contribution that holds anyone's family. The project runs this on every change it is sent, and you can run it first.
// Usage: node scripts/contribution-check.mjs [--base COMMIT]
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { root, hasPeople, readJson } from './lib/family.mjs';
import { startOf, changes } from './lib/changes.mjs';
const i = process.argv.indexOf('--base'), base = startOf(root, i < 0 ? null : process.argv[i + 1]); if (!base) { console.error('Say which version you started from, with --base COMMIT.'); process.exit(1); }
const { names, pictures } = changes(root, base), wrong = [], own = join(root, 'family');
// The four files that the project itself ships there may be edited, as long as they stay empty of people.
const SHIPPED = ['family/README.md', 'family/family.json', 'family/settings.json'];
for (const f of names) { if (f.startsWith('family/') && !SHIPPED.includes(f)) wrong.push(f + ': nothing in family/ may be sent. It is where people keep their own family'); if (/^(site|toolkit)\//.test(f)) wrong.push(f + ': built sites and downloads may not be sent'); if (/\.(ged|gedcom|gdz)$/i.test(f) && !f.startsWith('tests/')) wrong.push(f + ': a family tree file may not be sent'); }
if (hasPeople(own)) wrong.push('family/family.json: has people in it. It must be empty'); else if (existsSync(join(own, 'family.json'))) { const d = readJson(join(own, 'family.json')); for (const k of ['places', 'sources', 'artifacts', 'pictures', 'chapters', 'log', 'next']) if (Object.keys(d[k] || {}).length) wrong.push('family/family.json: "' + k + '" must be empty'); }
if (existsSync(own)) for (const f of readdirSync(own)) if (!f.startsWith('.') && !SHIPPED.includes('family/' + f)) wrong.push('family/' + f + ': must not be here');
for (const [f] of pictures) if (!/^example\/(scans|pictures)\//.test(f)) wrong.push(f + ': pictures may only be added to the example, with their source and licence');
if (wrong.length) { console.error('This change cannot be accepted:\n- ' + [...new Set(wrong)].join('\n- ')); process.exit(1); }
console.log('No family files in this change (' + names.length + ' file(s) looked at). This does not check for names: run scripts/privacy-check.mjs for that.');
