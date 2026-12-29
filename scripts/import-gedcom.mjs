// Brings in a family tree file (GEDCOM, .ged) from Ancestry, MyHeritage, Gramps and others.
// Usage: node scripts/import-gedcom.mjs TREE.ged --root "Full Name" [--to FAMILY_FOLDER]
// Nobody has checked an imported tree. So every parent comes in as "possible", every fact as "Unconfirmed", and the site draws them dotted until you prove them.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { root, readJson, hasPeople, sortable } from './lib/family.mjs';

const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; };
const want = opt('--root'), to = resolve(opt('--to') || join(root, 'family')), path = args[0], stop = s => { console.error(s); process.exit(1); };
if (!path || !existsSync(path)) stop('Say which file to import: node scripts/import-gedcom.mjs TREE.ged --root "Full Name"');

/* ---------- Reading ---------- */
const raw = readFileSync(path), utf16 = raw[0] === 0xff && raw[1] === 0xfe ? 'utf-16le' : raw[0] === 0xfe && raw[1] === 0xff ? 'utf-16be' : null;
let text; if (utf16) text = new TextDecoder(utf16).decode(raw); else try { text = new TextDecoder('utf-8', { fatal: true }).decode(raw); } catch { text = new TextDecoder('windows-1252').decode(raw); console.log('This file is not in UTF-8, so check that accented letters came through.'); }
text = text.replace(/^﻿/, ''); if (!/^\s*0\s+HEAD/.test(text)) stop('That does not look like a GEDCOM file. It should start with "0 HEAD".');
const records = []; { const open = []; let last = null;
  for (const line of text.split(/\r\n|\n|\r/)) { const m = line.match(/^\s*(\d+)\s+(?:@([^@]+)@\s+)?([A-Za-z0-9_]+)(?: (.*))?$/); if (!m) { if (last && line.trim()) last.value += ' ' + line.trim(); continue; }
    const [, level, id, tag, value = ''] = m, n = +level, node = { id, tag: tag.toUpperCase(), value: value.replace(/@@/g, '@'), kids: [] };
    if ((node.tag === 'CONC' || node.tag === 'CONT') && open[n - 1]) { open[n - 1].value += (node.tag === 'CONT' ? '\n' : '') + node.value; continue; }
    if (n === 0) records.push(node); else if (open[n - 1]) open[n - 1].kids.push(node); open[n] = node; open.length = n + 1; last = node; } }
const all = (n, tag) => n ? n.kids.filter(k => k.tag === tag) : [], one = (n, tag) => all(n, tag)[0], val = (n, tag) => (one(n, tag)?.value || '').trim(), ref = v => v.match(/@([^@]+)@/)?.[1];
const people = records.filter(r => r.tag === 'INDI' && r.id), families = records.filter(r => r.tag === 'FAM'), titles = new Map(records.filter(r => r.tag === 'SOUR').map(r => [r.id, val(r, 'TITL') || val(r, 'ABBR')]));
if (!people.length) stop('There are no people in that file.');

/* ---------- Dates and places ---------- */
const MONTH = { JAN: 'January', FEB: 'February', MAR: 'March', APR: 'April', MAY: 'May', JUN: 'June', JUL: 'July', AUG: 'August', SEP: 'September', OCT: 'October', NOV: 'November', DEC: 'December' };
function when(v) {
  let t = v.replace(/@#D[^@]*@\s*/g, '').replace(/^INT\s+/i, '').replace(/\(.*?\)/g, '').trim(); if (/\bB\.?C\.?\b/i.test(t)) return '';
  t = t.replace(/\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\b\.?/gi, m => MONTH[m.slice(0, 3).toUpperCase()]).replace(/\b0(\d) /g, '$1 ').replace(/^(ABT|EST|CAL|CIRCA|CA|ABOUT)\b\.?\s*/i, 'about ').replace(/^BEF(ORE)?\b\.?\s*/i, 'before ').replace(/^AFT(ER)?\b\.?\s*/i, 'after ').replace(/^BET(WEEN)?\b\.?\s*(.*?)\s+(?:AND|-)\s+(.*)$/i, 'between $2 and $3').replace(/^FROM\s+(.*?)\s+TO\s+(.*)$/i, '$1 to $2').replace(/^FROM\s+/i, 'from ').replace(/^TO\s+/i, 'until ').replace(/\s+/g, ' ');
  return sortable(t) ? t : '';
}
const places = {}, keys = new Map(), plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
function placeKey(n) {
  const p = one(n, 'PLAC'), name = (p?.value || '').split(',').map(x => x.trim()).filter(Boolean).join(', '); if (!name) return '';
  if (!keys.has(name)) { let k = plain(name) || 'place' + (keys.size + 1); while (places[k]) k += '_' + keys.size; keys.set(name, k); places[k] = { name };
    const map = one(p, 'MAP'), deg = (v, neg) => v ? +v.replace(/^[A-Za-z]/, '') * (neg.test(v) ? -1 : 1) : NaN, lat = deg(val(map, 'LATI'), /^S/i), lon = deg(val(map, 'LONG'), /^W/i); if (Number.isFinite(lat) && Number.isFinite(lon)) Object.assign(places[k], { lat, lon }); }
  return keys.get(name);
}

/* ---------- People ---------- */
const SRC = 'imported_tree', ids = new Map(); for (const p of people) { let id = 'p_' + (plain(p.id) || ids.size + 1); while ([...ids.values()].includes(id)) id += 'x'; ids.set(p.id, id); }
const nameOf = p => { const n = one(p, 'NAME'), t = (n?.value || '').replace(/\//g, ' ').replace(/\s+/g, ' ').trim(); return t || [val(n, 'GIVN'), val(n, 'SURN')].filter(Boolean).join(' ') || 'Name not known'; };
const cited = n => [...new Set(all(n, 'SOUR').map(s => titles.get(ref(s.value)) || (ref(s.value) ? '' : s.value)).filter(Boolean))];
const fact = (label, n) => { const date = when(val(n, 'DATE')), place = placeKey(n), c = cited(n); return { label, ...(date && { date }), ...(place && { place }), conf: 'Unconfirmed', src: [SRC], ...(c.length && { note: 'The imported tree gives as its source: ' + c.join('; ') }) }; };
const LABEL = { BIRT: 'Born', CHR: 'Baptised', BAPM: 'Baptised', DEAT: 'Died', BURI: 'Buried', CREM: 'Buried', EMIG: 'Emigrated', IMMI: 'Arrived', NATU: 'Became a citizen', CENS: 'Listed in a census', RESI: 'Lived here' };
const out = new Map(), notes = [];
for (const p of people) {
  const n = one(p, 'NAME'), sex = { M: 'm', F: 'f' }[val(p, 'SEX').toUpperCase()], surname = val(n, 'SURN') || n?.value.match(/\/([^/]*)\//)?.[1].trim(), facts = [];
  for (const e of p.kids) { if (LABEL[e.tag]) { const f = fact(LABEL[e.tag], e); if (f.date || f.place || e.tag === 'DEAT') facts.push(f); } else if (e.tag === 'OCCU' && e.value.trim()) facts.push(fact('Worked as ' + e.value.trim(), e)); }
  const first = new Set(); const kept = facts.filter(f => { if (!/^(Born|Died|Buried)$/.test(f.label)) return true; if (!first.has(f.label)) { first.add(f.label); return true; } notes.push(nameOf(p) + ': the file has more than one "' + f.label + '". The first was used: check the others in the file'); return false; });
  if (!kept.length) kept.push({ label: 'Named in an imported family tree', conf: 'Unconfirmed', src: [SRC] });
  out.set(p.id, { id: ids.get(p.id), name: nameOf(p), ...(surname && { surname }), ...(sex && { sex }), facts: kept, bio: '', open: [] });
}
for (const f of families) {
  const husb = ref(val(f, 'HUSB')), wife = ref(val(f, 'WIFE')), a = out.get(husb), b = out.get(wife);
  if (a && b) { a.spouse = [...new Set([...(a.spouse || []), b.id])]; b.spouse = [...new Set([...(b.spouse || []), a.id])]; for (const m of all(f, 'MARR')) { const x = fact('Married', m); if (x.date || x.place) { a.facts.push({ ...x, label: 'Married ' + b.name }); b.facts.push({ ...x, label: 'Married ' + a.name }); } } }
  for (const c of all(f, 'CHIL')) {
    const kid = out.get(ref(c.value)), rec = people.find(p => p.id === ref(c.value)); if (!kid || !(a || b)) continue;
    const tie = all(rec, 'FAMC').find(x => ref(x.value) === f.id), kind = val(tie, 'PEDI').toLowerCase(); if (/adopt|foster|seal/.test(kind)) { kid.open.push('The imported tree has ' + [a, b].filter(Boolean).map(x => x.name).join(' and ') + ' as ' + (kind.startsWith('adopt') ? 'adoptive' : 'foster') + ' parents. They are not drawn as parents by birth.'); continue; }
    if (kid.maybe) { notes.push(kid.name + ': the file gives two sets of parents. The first was used'); kid.open.push('The imported tree also gives ' + [a, b].filter(Boolean).map(x => x.name).join(' and ') + ' as parents.'); continue; }
    kid.maybe = { ...(a && { father: a.id }), ...(b && { mother: b.id }) }; kid.proof = 'This link comes from an imported tree that nobody has checked. A birth, baptism or marriage record that names the parents would prove it.';
  }
}
const list = [...out.values()], parents = new Set(list.flatMap(p => Object.values(p.maybe || {})));
for (const p of list) p.link = parents.has(p.id) ? 'Possible' : 'Unconfirmed';

/* ---------- Who is in the middle ---------- */
const low = s => plain(s).replace(/_/g, ' '), hits = want ? list.filter(p => p.id === want || p.id === 'p_' + plain(want) || low(p.name) === low(want)) : [];
if (hits.length !== 1) { const near = hits.length ? hits : want ? list.filter(p => low(want).split(' ').every(w => low(p.name).includes(w))) : [], born = p => p.facts.find(f => f.label === 'Born')?.date || 'no birth date';
  stop((want ? hits.length ? hits.length + ' people have that name.' : 'Nobody is called exactly "' + want + '".' : 'Say who the tree should start from.') + (near.length ? ' Use one of these ids with --root:\n' + near.slice(0, 20).map(p => '  ' + p.id + '  ' + p.name + ', ' + born(p)).join('\n') : ' Add --root "Full Name", as it is written in the file.')); }
hits[0].link = 'Confirmed';
const today = new Date().toISOString().slice(0, 10), data = { meta: { root: hits[0].id }, people: list, places, sources: { [SRC]: { kind: 'Imported family tree', cite: 'Family tree file ' + basename(path) + ', imported ' + today + '. Nobody has checked it yet.' } }, artifacts: [], pictures: {}, chapters: [], next: [{ kind: 'Imported tree', title: 'Prove the nearest links first', text: 'Start with parents and grandparents. Find a record for each link, then move that parent from "maybe" into the main tree.', cost: '' }], log: [] };
let file = join(to, 'family.json'); if (hasPeople(to)) { mkdirSync(join(to, 'inbox'), { recursive: true }); file = join(to, 'inbox', 'imported-' + today + '.json'); console.log('This family already has people in it, so nothing in it was changed.'); }
else { mkdirSync(to, { recursive: true }); if (existsSync(file)) { const had = readJson(file); if (had.meta?.updated) data.meta.updated = undefined; } }
writeFileSync(file, JSON.stringify(data, null, 1) + '\n');
console.log(list.length + ' people, ' + families.length + ' couples and ' + Object.keys(places).length + ' places written to ' + file + '\nEvery link is only "possible" until you prove it.' + (Object.values(places).some(p => p.lat == null) ? '\nPlaces with no position are not on the map yet. Add "lat" and "lon" to the ones that matter.' : '') + (notes.length ? '\nTo check:\n- ' + notes.slice(0, 20).join('\n- ') : ''));
