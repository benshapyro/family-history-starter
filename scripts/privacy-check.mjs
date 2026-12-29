// Looks for anything about your family in a change you are about to send back to the project.
// Run it from the clean copy: node scripts/privacy-check.mjs --family /path/to/your/own/family [--base COMMIT]
// It only reads. The names it finds are shown on this computer and go nowhere else.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, relative, sep } from 'node:path';
import { root, readJson } from './lib/family.mjs';
import { startOf, changes, withoutPixels, git, SHIPPED } from './lib/changes.mjs';
import { familyIn } from './lib/push.mjs';

const opt = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; }, stop = s => { console.error(s); process.exit(1); };
const given = opt('--family'); if (!given) stop('Say where your own family folder is: node scripts/privacy-check.mjs --family /path/to/your/family');
const family = resolve(given), file = existsSync(join(family, 'family.json')) ? join(family, 'family.json') : join(family, 'family', 'family.json'); if (!existsSync(file)) stop('There is no family.json in ' + family);
const home = resolve(file, '..'), inHere = !relative(root, home).startsWith('..') && !relative(root, home).includes(':'); if (inHere) stop('Do not send a change from the folder that holds your family. Make a fresh copy of the project somewhere else, make the change again there, and run this from that copy.');
const base = startOf(root, opt('--base')); if (!base) stop('Say which version you started from, with --base COMMIT. (Use the first commit of the fresh copy, before your change.)');
const d = readJson(file); if (!(d.people || []).length) stop('There is nobody in ' + file + ', so there is nothing to compare with. Check the path.');

/* ---------- What to look for ---------- */
const fold = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘]/g, "'").toLowerCase(), sure = new Map(), maybe = new Map();
const add = (m, term, why) => { const t = fold(term).replace(/\s+/g, ' ').trim(); if (t.length > 2 && !/^\d{1,4}$/.test(t)) m.has(t) || m.set(t, why); };
/* An id that is one plain word may turn up in any sentence, so it is only something to look at. One with a digit, a dash, an underscore or a capital inside it is certain. */
const addId = (id, why) => add(/^\p{L}\p{Ll}*$/u.test(String(id)) ? maybe : sure, id, why);
const words = (s, why) => { for (const w of String(s || '').split(/[^\p{L}\p{M}'’-]+/u)) if (w.length > 2 || /[^\u{0}-\u{24f}]/u.test(w)) add(maybe, w, why); };
for (const p of d.people) { for (const n of [p.name, p.short, p.call, p.surname, ...[p.also || []].flat()]) if (n) { if (/\s/.test(n.trim())) add(sure, n, 'the name of someone in your family'); words(n, 'part of a name in your family'); } addId(p.id, 'an id from your family file');
  for (const f of p.facts || []) { if (/\b\d{1,2} \p{L}+ \d{4}\b/u.test(f.date || '')) add(sure, f.date, 'a date from your family file'); words((f.label || '').replace(/^(Born|Died|Buried|Baptised|Married|Arrived in|Named as|Named|Living with|Living|Listed as|Listed|Worked as)\b/, ''), 'a word from a fact in your family file'); } }
for (const [k, x] of Object.entries(d.places || {})) { if (/_/.test(k)) add(sure, k, 'a place key from your family file'); add(maybe, x.name, 'a place in your family file'); for (const part of (x.name || '').split(',')) add(maybe, part, 'a place in your family file'); }
for (const [k, s] of Object.entries(d.sources || {})) { addId(k, 'a source id from your family file'); add(sure, s.cite, 'a source from your family file'); if (s.url) add(sure, s.url, 'a link from your family file'); }
for (const a of [...(d.artifacts || []), ...(d.chapters || [])]) { addId(a.id, 'a record or story id from your family file'); add(sure, a.title, 'a title from your family file'); }
const walk = f => readdirSync(f).flatMap(n => { const p = join(f, n); return n.startsWith('.') ? [] : statSync(p).isDirectory() ? walk(p) : [n]; }); for (const n of walk(home)) if (!/^(family|settings)\.json$|^readme\.md$/i.test(n)) { add(sure, n, 'the name of a file in your family folder'); add(maybe, n.replace(/\.\w+$/, ''), 'the name of a file in your family folder'); }
const title = existsSync(join(home, 'settings.json')) && readJson(join(home, 'settings.json')).title; if (title && title !== 'Our family history') { add(sure, title, 'the title of your site'); words(title, 'part of the title of your site'); }

/* ---------- Looking ---------- */
// A single word that the published project already uses is only a warning sign when it stands beside others, so it is counted apart.
const old = fold(git(root, 'grep', '-h', '-I', '-e', '', base, '--', '.', ':!map')), letters = /[\p{L}\p{N}_]/u;
const find = (text, term) => { const out = []; for (let i = text.indexOf(term); i >= 0 && out.length < 3; i = text.indexOf(term, i + 1)) { const a = text[i - 1] || ' ', b = text[i + term.length] || ' '; if ((!letters.test(a) || !letters.test(term[0])) && (!letters.test(b) || !letters.test(term.at(-1)))) out.push(text.slice(Math.max(0, i - 30), i + term.length + 30).replace(/\s+/g, ' ')); } return out; };
const common = new Set([...maybe.keys()].filter(t => find(old, t).length)), known = new Set([...sure.keys()].filter(t => find(old, t).length)), change = changes(root, base), hits = [], looks = [], quiet = new Set();
const search = (where, text) => { const t = fold(text).replace(/\s+/g, ' '); for (const [term, why] of sure) for (const s of find(t, term)) (known.has(term) ? looks : hits).push([where, term, why, s]); for (const [term, why] of maybe) if (!sure.has(term)) for (const s of find(t, term)) if (common.has(term)) quiet.add(term); else looks.push([where, term, why, s]); };
for (const [where, text] of change.texts) search(where, text);
for (const f of change.names) search('the file name ' + f, f.replace(/[/_.-]/g, ' ') + ' ' + f);
for (const [f, whole] of change.pictures) { const b = withoutPixels(whole); search('inside the picture or file ' + f, b.toString('latin1').replace(/[^\x20-\x7e]+/g, ' ')); search('inside the picture or file ' + f, b.toString('utf8').replace(/[^\p{L}\p{N}\p{P}]+/gu, ' ')); }
// The empty files that the project ships in family/ may change. Nothing else there may be sent, and neither may a version with people in it, even one that was later emptied.
const kept = change.names.filter(f => f.split('/')[0].toLowerCase() === 'family' && !SHIPPED.includes(f)), held = familyIn(root, ['HEAD']);
if (kept.length) hits.push(['the changed files', 'family/', 'nothing of yours in this folder may be sent', kept.join(', ')]); else if (held) hits.push(['the files being sent', 'a family', 'it must never be sent', held]);

const show = l => [...new Map(l.map(x => [x[0] + x[1], x])).values()].slice(0, 60).map(([where, term, why, s]) => '- "' + term + '" (' + why + ')\n    in ' + where + ': …' + s + '…').join('\n');
console.log('Compared ' + change.names.length + ' changed file(s) with ' + (sure.size + maybe.size) + ' names, places and other details from your family.');
if (hits.length) console.log('\nFOUND. These are from your family file. Take them out:\n' + show(hits));
if (looks.length) console.log('\nLOOK AT THESE. Each may be an ordinary word, or may be your family:\n' + show(looks));
if (quiet.size) console.log('\nThese words are in your family file and in your change, but the project already used them, so they are only mentioned here: ' + [...quiet].slice(0, 40).join(', '));
if (change.pictures.length) console.log('\nOPEN THESE YOURSELF. This check cannot see what a picture shows:\n' + change.pictures.map(x => '- ' + x[0]).join('\n'));
if (change.gone.length) console.log('\nThese files were added or changed and then removed. They are still in the history, so check them or start again from a clean copy:\n' + change.gone.map(f => '- ' + f).join('\n'));
if (/@(?!users\.noreply\.github\.com)/.test(change.log)) console.log('\nThe commits show an email address. If you would rather not publish it, use the no-reply address from GitHub’s email settings.');
console.log(hits.length ? '\nNot ready to send.' : looks.length || change.pictures.length || change.gone.length ? '\nNothing certain was found, but look at everything listed above before you send.' : '\nNothing found. Still read the whole change before you send it.');
process.exit(hits.length ? 1 : looks.length || change.pictures.length || change.gone.length ? 2 : 0);
