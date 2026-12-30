// Reads a family folder, fills in what can be worked out, and checks the rest. The build, the checks and the import all use this.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { locate, areaWords } from './map.mjs';
import { NAMES, isHex, palette, hardToSee } from './colours.mjs';

if (+process.versions.node.split('.')[0] < 20) { console.error('This needs Node.js 20 or newer. You have ' + process.version + '. Get the current version from https://nodejs.org'); process.exit(1); }
export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const GRADES = ['Unconfirmed', 'Possible', 'Strong', 'Confirmed'];
/* How a source was seen. What was only read in a search result, or only in an index, cannot carry a high grade by itself. */
export const SEEN = ['original', 'copy', 'index', 'search'];
export const PAGES = ['family', 'tree', 'fan', 'time', 'places', 'records', 'stories', 'research'];
export const BIRTH = /^(Born|Birth registered|Baptised)/, DEATH = /^(Died|Death registered|Buried)/;
const RANK = Object.fromEntries(GRADES.map((g, i) => [g, i]));

export function readJson(path) {
  const text = readFileSync(path, 'utf8').replace(/^﻿/, '');
  try { return JSON.parse(text); } catch (e) { console.error(path + ' is not valid JSON, so nothing was built.\n' + e.message); process.exit(1); }
}

/* ---------- Settings ---------- */
export const DEFAULTS = {
  title: 'Our family history',
  colours: {}, // colours.mjs has the site's own
  fonts: { body: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', headings: '', files: {} },
  pages: Object.fromEntries(PAGES.map(p => [p, true])),
  timelineBands: [[1914, 1918], [1939, 1945]],
};
export function readSettings(folder) {
  const path = join(folder, 'settings.json'), own = existsSync(path) ? readJson(path) : {};
  return { ...DEFAULTS, ...own, colours: palette(own.colours), fonts: { ...DEFAULTS.fonts, ...own.fonts }, pages: { ...DEFAULTS.pages, ...own.pages, family: true } };
}
export function checkSettings(s, folder, wrong, advice, lines = []) {
  const { families, ...named } = s.colours;
  for (const [k, v] of Object.entries(named)) if (!NAMES.includes(k)) wrong.push('settings: there is no colour called "' + k + '". docs/family-file.md lists them'); else if (!isHex(v)) wrong.push('settings: the colour "' + k + '" must look like #1c1c1a, not ' + v);
  if (!Array.isArray(families) || !families.length || !families.every(isHex)) wrong.push('settings: "families" must be a list of colours like #094bae');
  if (s.possibleInTree !== undefined && typeof s.possibleInTree !== 'boolean') wrong.push('settings: "possibleInTree" must be true or false');
  if (wrong.length) return;
  advice.push(...hardToSee(s.colours, lines));
  for (const f of Object.values(s.fonts.files || {})) if (!existsSync(join(folder, f))) wrong.push('settings: missing font file ' + f);
  for (const f of [s.fonts.body, s.fonts.headings]) if (/[<>{};]/.test(f)) wrong.push('settings: a font should be a list of font names, with nothing else');
}

/* ---------- Dates ---------- */
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const two = n => String(n).padStart(2, '0');
/* A date as people write it, turned into one that sorts: "about 3 May 1890" becomes 1890-05-03. */
export function sortable(date) {
  const t = String(date || '').toLowerCase(), iso = t.match(/\b(\d{4})-(\d{2})(?:-(\d{2}))?\b/); if (iso) return iso[0];
  const y = t.match(/\b(\d{3,4})(?:s\b|\b)/); if (!y) return '';
  const m = MONTHS.findIndex(x => new RegExp('\\b' + x.slice(0, 3) + '(' + x.slice(3) + '|\\.?)\\b').test(t.slice(0, y.index))), d = m >= 0 && t.slice(0, y.index).match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/);
  return y[1].padStart(4, '0') + (m >= 0 ? '-' + two(m + 1) + (d ? '-' + two(d[1]) : '') : '');
}
const yearIn = d => +(sortable(d).slice(0, 4)) || null;

/* ---------- Pictures ---------- */
/* The width and height as a browser shows them, so a phone photo that is stored on its side comes out the right way up. */
export function sizeOf(path) {
  const b = readFileSync(path);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.toString('latin1', 0, 3) === 'GIF') return [b.readUInt16LE(6), b.readUInt16LE(8)];
  if (b.toString('latin1', 8, 12) === 'WEBP') { const k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : k === 'VP8L' ? [1 + (b.readUInt32LE(21) & 0x3fff), 1 + ((b.readUInt32LE(21) >> 14) & 0x3fff)] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; }
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let turned = false;
  for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m === 0xff) { i++; continue; } if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
    const len = b.readUInt16BE(i + 2);
    if (m === 0xe1 && b.toString('latin1', i + 4, i + 8) === 'Exif') { try { const t = i + 10, le = b.toString('latin1', t, t + 2) === 'II', r16 = o => le ? b.readUInt16LE(o) : b.readUInt16BE(o), at = t + (le ? b.readUInt32LE(t + 4) : b.readUInt32BE(t + 4)), n = r16(at); for (let k = 0; k < n; k++) if (r16(at + 2 + k * 12) === 0x0112) turned = r16(at + 10 + k * 12) > 4; } catch { /* no usable orientation */ } }
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { const w = b.readUInt16BE(i + 7), h = b.readUInt16BE(i + 5); return turned ? [h, w] : [w, h]; }
    i += 2 + len; }
  return null;
}

/* ---------- The example must never mix with a real family ---------- */
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 20), norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const MARKS = join(root, 'scripts', 'lib', 'example-marks.json');
/* Fingerprints of the invented family, so it can still be recognised after the example folder is deleted. */
export function marksOf(folder) {
  const d = readJson(join(folder, 'family.json')), files = ['scans', 'pictures', 'sounds'].flatMap(s => existsSync(join(folder, s)) ? readdirSync(join(folder, s)).filter(f => !f.startsWith('.')).map(f => hash(readFileSync(join(folder, s, f)))) : []);
  return { ids: [...d.people.map(p => p.id), ...Object.keys(d.sources), ...d.artifacts.map(a => a.id), ...d.chapters.map(c => c.id)].map(hash).sort(), people: d.people.map(p => hash(norm(p.name) + '|' + (yearIn(p.facts?.find(f => BIRTH.test(f.label))?.date) || ''))).sort(), sources: Object.values(d.sources).map(s => hash(norm(s.cite))).sort(), files: files.sort() };
}
export function exampleTraces(folder, d) {
  if (!existsSync(MARKS)) return ['scripts/lib/example-marks.json is missing, so the example cannot be told apart from your family'];
  const m = readJson(MARKS), has = Object.fromEntries(Object.entries(m).map(([k, l]) => [k, new Set(l)])), out = [];
  for (const p of d.people || []) if (has.ids.has(hash(String(p.id))) || has.people.has(hash(norm(p.name) + '|' + (yearIn((p.facts || []).find(f => BIRTH.test(f.label))?.date) || '')))) out.push('the invented person ' + p.name + ' (' + p.id + ') is in your family file');
  for (const [k, s] of Object.entries(d.sources || {})) if (has.ids.has(hash(k)) || has.sources.has(hash(norm(s.cite)))) out.push('the invented source ' + k + ' is in your family file');
  for (const x of [...(d.artifacts || []), ...(d.chapters || [])]) if (has.ids.has(hash(String(x.id)))) out.push('the invented record or story ' + x.id + ' is in your family file');
  for (const s of ['scans', 'pictures', 'sounds']) if (existsSync(join(folder, s))) for (const f of readdirSync(join(folder, s))) if (!f.startsWith('.') && has.files.has(hash(readFileSync(join(folder, s, f))))) out.push('the example picture ' + s + '/' + f + ' is in your family folder');
  return out;
}

/* ---------- Names and branches ---------- */
const SMALL = /^(da|das|de|del|della|der|den|di|do|dos|du|la|le|af|av|van|von|zu|ten|ter|bin|ibn|bint|al|el|ben|bat|mac|ap)$/i;
export function surname(p) {
  if (p.surname) return p.surname; if (/\b(unknown|not known)\b/i.test(p.name)) return 'Not known';
  const l = p.name.replace(/\(.*?\)/g, '').split(',')[0].trim().split(/\s+/).filter(w => !/^(jr|sr|junior|senior|i{1,3}|iv|v)\.?$/i.test(w)); if (l.length < 2) return p.name.trim();
  let i = l.length - 1; while (i > 1 && SMALL.test(l[i - 1])) i--; return l.slice(i).join(' ');
}
const slug = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
/* One branch for each grandparent, or for a parent whose own parents are not known. Everyone else takes the branch of whoever joins them to the tree. */
function branches(d, P) {
  const up = (p, k) => P.get(p?.[k] || p?.maybe?.[k]), both = p => ['father', 'mother'].map(k => [k, up(p, k)]).filter(x => x[1]);
  if (!d.lines?.length) {
    const top = P.get(d.meta.root), l = [];
    for (const [side, q] of both(top)) { const g = both(q); for (const [, p] of g.length ? g : [[side, q]]) if (!l.some(x => x.from === p.id)) l.push({ from: p.id, title: surname(p) === 'Not known' ? surname(q) : surname(p), side }); }
    for (const x of l) x.name = x.title;
    for (const x of l) if (l.filter(y => y.name === x.name).length > 1) { const same = l.filter(y => y.name === x.name && y.side === x.side).length > 1; x.title = same ? P.get(x.from).name : x.name + ' (' + x.side + '’s side)'; }
    d.lines = l.map(({ from, title }) => ({ from, title }));
  }
  const used = new Set(); d.lines.forEach((l, i) => { l.id ||= slug(l.title) || 'branch' + (i + 1); while (used.has(l.id)) l.id += i + 1; used.add(l.id); });
  const kids = new Map(); for (const p of d.people) for (const [, q] of both(p)) kids.set(q.id, [...(kids.get(q.id) || []), p]);
  const set = (p, id) => { if (p && !p.line) { p.line = id; return true; } return false; };
  for (const l of d.lines) for (const q = l.from ? [P.get(l.from)] : []; q.length;) { const p = q.shift(); if (set(p, l.id)) q.push(...both(p).map(x => x[1])); }
  for (let more = true; more;) { more = false;
    for (const step of [p => both(p).map(x => x[1]), p => (p.spouse || []).map(s => P.get(s)), p => kids.get(p.id) || []]) { for (const p of d.people) if (!p.line) { const from = step(p).find(x => x?.line); if (from) more = set(p, from.line) || more; } if (more) break; } }
}

/* ---------- Filling in ---------- */
const list = v => v == null ? [] : Array.isArray(v) ? v : [v];
const clean = d => String(d || '').replace(/^(about|around|circa|c\.?|abt\.?) /i, 'about ');
function yearsOf(p) {
  const say = f => { const t = clean(f.date), y = yearIn(t); return !y ? '' : (t.match(/^(about|before|after|by) /i)?.[0].toLowerCase() || '') + y; };
  const best = re => p.facts.filter(f => re.test(f.label) && yearIn(f.date)).sort((a, b) => RANK[b.conf] - RANK[a.conf])[0], b = best(BIRTH), d = best(DEATH);
  if (b && d) return say(b) + ' – ' + say(d); if (p.alive) return b ? 'born ' + say(b) : 'living'; if (b) return 'born ' + say(b); if (d) return 'died ' + say(d);
  const seen = p.facts.filter(f => yearIn(f.date)).map(f => yearIn(f.date)).sort((x, y) => x - y); return seen.length ? 'recorded ' + seen[0] : 'dates unknown';
}
export function fillIn(d, folder, settings, wrong, advice, today = new Date().toISOString().slice(0, 10)) {
  const need = (ok, what) => { if (!ok) wrong.push(what); return ok; };
  d.meta = { updated: today, ...d.meta }; d.sources ||= {}; d.places ||= {}; d.artifacts ||= []; d.pictures ||= {}; d.chapters ||= []; d.log ||= []; d.next ||= []; d.groups ||= [];
  const now = +d.meta.updated.slice(0, 4);
  for (const p of d.people) { need(/^\w+$/.test(p.id || ''), 'a person needs an id made of plain letters, numbers and _: ' + (p.id || p.name)); if (!need(p.name, p.id + ': needs a name')) p.name = '?'; }
  const P = new Map(d.people.map(p => [p.id, p])); need(P.size === d.people.length, 'two people have the same id: ' + d.people.map(p => p.id).filter((x, i, l) => l.indexOf(x) !== i).join(', '));
  d.meta.root ||= d.people[0]?.id; if (!need(P.has(d.meta.root), 'meta.root must be the id of the person in the middle')) return P;
  for (const p of d.people) {
    p.facts = list(p.facts); p.open = list(p.open); p.bio ||= ''; p.spouse = list(p.spouse); if (p.maybe && !p.maybe.father && !p.maybe.mother) delete p.maybe;
    for (const f of p.facts) { f.label ||= ''; f.date = clean(f.date); f.sort ??= sortable(f.date); f.src = list(f.src); f.place ||= ''; }
    for (const h of p.hear || []) h.length ||= '';
  }
  for (const p of d.people) for (const s of p.spouse) { const q = P.get(s); if (q && !q.spouse.includes(p.id)) q.spouse.push(p.id); }
  /* "possibleInTree" lets a possible parent stand in father or mother. From here on it is a possible link like any other, so it is dotted, labelled and never counted as proven. "kept" only says to draw it without being asked. */
  for (const p of d.people) { delete p.kept; if (settings.possibleInTree === true) for (const k of ['father', 'mother']) if (p[k] && (p[k + 'Link'] || p.parentLink) === 'Possible') {
    if (!need(!p.maybe?.[k], p.id + ': has two possible ' + k + 's, one in the main tree and one in "maybe". Choose one for now, and name the other in "open"')) continue;
    p.maybe = { ...p.maybe, [k]: p[k] }; (p.kept ||= []).push(k); delete p[k]; delete p[k + 'Link']; } }
  for (const p of d.people) if (!p.link) { // the grade of the tie that brings someone into the tree
    const grades = d.people.flatMap(c => ['father', 'mother'].flatMap(k => c[k] === p.id ? [c[k + 'Link'] || c.parentLink] : [])).filter(g => GRADES.includes(g));
    p.link = p.id === d.meta.root ? 'Confirmed' : grades.length ? grades.sort((a, b) => RANK[b] - RANK[a])[0] : d.people.some(c => Object.values(c.maybe || {}).includes(p.id)) ? 'Possible' : p.parentLink || (p.maybe && 'Possible');
  }
  const unsaid = new Set(), near = p => [p.father, p.mother, ...p.spouse];
  for (const p of d.people) {
    const born = yearIn(p.facts.find(f => BIRTH.test(f.label))?.date), dead = p.facts.some(f => DEATH.test(f.label));
    if (p.alive === 'unknown') p.alive = false; // asked, and nobody knows
    if (!need([undefined, true, false].includes(p.alive), p.id + ': "alive" is true, false or "unknown"')) p.alive = false;
    if (p.alive === undefined) { if (!dead && !born) unsaid.add(p.id); p.alive = !dead && !!born && now - born < 100; if (p.alive) advice.push(p.id + ': no death is recorded and they were born in ' + born + ', so they are treated as living. Add "alive": false if not'); }
    if (p.alive) need(!dead, p.id + ': marked as living, but has a death or burial');
    p.years ||= yearsOf(p);
  }
  // With no birth or death to go on, someone is written about as if they had died. Close to a living person that may be wrong, and hurtful, so say so.
  for (const p of d.people) if (unsaid.has(p.id) && d.people.some(q => q.alive && (near(p).includes(q.id) || near(q).includes(p.id)))) advice.push(p.id + ': nothing says whether they are living, so the site writes about them as if they had died. Ask, then add "alive": true or false, or "unknown" if nobody can say');
  // Places: the country and area come from the position, so nobody has to know what the map calls them.
  for (const [k, x] of Object.entries(d.places)) { need(/^\w+$/.test(k), 'place ' + k + ': use plain letters, numbers and _ for its key'); if (!need(x.name, 'place ' + k + ': needs a name')) x.name = k;
    if (x.lat == null || x.lon == null) { delete x.lat; delete x.lon; x.country ||= ''; advice.push('place ' + k + ': has no lat and lon, so it is not on the map. For a town or village, look up its position and add it. Leave a whole country as it is'); continue; }
    if (!need(Math.abs(x.lat) <= 90 && Math.abs(x.lon) <= 180, 'place ' + k + ': lat must be -90 to 90 and lon -180 to 180')) continue;
    if (!x.country || !x.region) { const at = locate(x.lat, x.lon, x.country); if (!x.country && !at.country) advice.push('place ' + k + ': the map has no land there. Check lat and lon, or add its "country"'); x.country ||= at.country || 'Elsewhere'; if (at.region) x.region ||= at.region; } }
  for (const c of new Set(Object.values(d.places).map(x => x.country))) { const l = Object.values(d.places).filter(x => x.country === c && x.lat != null); if (l.some(x => x.region)) for (const x of l) x.region ||= 'Elsewhere in ' + c; }
  d.areaWords = areaWords(new Set(Object.values(d.places).map(x => x.country)));
  // Pictures and scans: sizes are read from the files.
  const shot = (dir, f, who) => { if (!need(/^[\p{L}\p{N}_.-]+$/u.test(f), who + ': rename ' + f + ' using only letters, numbers, - and _')) return [0, 0]; const path = join(folder, dir, f); if (!need(existsSync(path), who + ': missing file ' + dir + '/' + f)) return [0, 0]; const s = sizeOf(path); need(s, who + ': ' + f + ' is not a JPEG, PNG, WebP or GIF. Make a JPEG copy of it first'); return s || [0, 0]; };
  for (const a of d.artifacts) { a.people = list(a.people); a.date ||= ''; a.place ||= ''; a.type ||= ''; if (a.year === undefined) a.year = yearIn(a.date); if (a.img && !a.img.length) delete a.img; if (typeof a.img === 'string') a.img = [a.img];
    if (a.img) a.img = a.img.map(x => { const f = Array.isArray(x) ? x[0] : x; return [f, ...shot('scans', f, a.id)]; }); a.rows = list(a.rows); a.head ||= a.rows[0]?.length === 2 ? ['Detail', 'What it says'] : a.rows[0]?.map(() => ''); }
  for (const [k, x] of Object.entries(d.pictures)) { x.people = list(x.people); x.title ||= x.cap || ''; x.text ||= ''; x.lic ||= ''; x.by ||= ''; x.url ||= ''; x.lurl ||= ''; x.place ||= ''; x.group ||= x.of || x.own ? 'Family photographs' : 'Places and things'; x.cap ||= x.title; if (x.ai) for (const k of ['title', 'cap']) if (!/^AI picture/.test(x[k])) x[k] = 'AI picture, not a real likeness: ' + x[k]; [x.w, x.h] = shot('pictures', x.file || '', 'picture ' + k); }
  for (const c of d.chapters) { c.paras = list(c.paras); c.when ||= ''; c.dek ||= ''; c.part ||= 'Stories'; }
  d.parts = [...new Set(d.chapters.map(c => c.part))].map(t => ({ title: t, note: '', ...(d.parts || []).find(p => p.title === t) })).sort((a, b) => { const at = x => { const i = (d.partOrder || []).indexOf(x.title); return i < 0 ? 99 : i; }; return at(a) - at(b); });
  d.log = d.log.map(r => Array.isArray(r) ? r : [r.family || '', r.search || '', r.result || '', [r.date, r.note].filter(Boolean).join('. ')]);
  for (const n of d.next) n.kind ||= 'Next steps';
  for (const g of d.groups) { g.head ||= 'Groups'; g.people = list(g.people); }
  if (!d.meta.best) d.meta.best = d.artifacts.filter(a => a.img && !a.hyp).slice(0, 6).map(a => a.id);
  branches(d, P); delete d.partOrder;
  // In some languages the surname comes first. A child who shares a father's first word but not the last word shows it, and so does a "surname" or a "call" that says so. The phone then keeps the whole name.
  for (const p of d.people) { const w = p.name.split(' '), f = (P.get?.(p.father || p.maybe?.father) || d.people.find(x => x.id === (p.father || p.maybe?.father)))?.name.split(' '); if (p.surname && p.name.startsWith(p.surname + ' ') || w.length > 2 && (p.call && p.name.endsWith(' ' + p.call) || f?.length > 2 && f[0] === w[0] && f.at(-1) !== w.at(-1))) p.lastFirst = true; }
  d.lines = d.lines.map(({ id, title, colour }, i) => ({ id, title, colour: colour || settings.colours.families[i % settings.colours.families.length] }));
  const possible = new Set(d.people.flatMap(p => Object.entries(p.maybe || {}).filter(([k]) => !p.kept?.includes(k)).map(x => x[1]))).size, proven = new Set(d.people.flatMap(p => [p.father, p.mother]).filter(Boolean)).size;
  d.meta.maybe = typeof settings.showPossible === 'boolean' ? settings.showPossible : possible > proven; // a tree that is mostly leads opens with them showing, dotted
  d.meta.bands = settings.timelineBands || [];
  const has = { places: d.people.some(p => p.facts.some(f => f.place && f.conf !== 'Unconfirmed' && d.places[f.place]?.lat != null)), records: d.artifacts.length, stories: d.chapters.length };
  d.meta.pages = PAGES.filter(p => settings.pages[p] !== false && (!(p in has) || has[p]));
  return P;
}

/* ---------- Checking ---------- */
export function check(d, P, folder, wrong, advice) {
  const need = (ok, what) => { if (!ok) wrong.push(what); return ok; }, hint = (ok, what) => { if (!ok) advice.push(what); };
  for (const p of d.people) {
    need(GRADES.includes(p.link), p.id + ': say how sure you are that they belong, with "link": Confirmed, Strong, Possible or Unconfirmed');
    for (const f of p.facts) {
      need(f.label, p.id + ': a fact has no label'); need(f.src.length, p.id + ': no source for "' + f.label + '"');
      need(GRADES.includes(f.conf), p.id + ': say how sure you are of "' + f.label + '", with "conf"');
      for (const s of f.src) need(d.sources[s], p.id + ': unknown source ' + s);
      const seen = f.src.map(s => d.sources[s]?.seen); if (seen.length) { need(!seen.every(x => x === 'search') || RANK[f.conf] <= RANK.Possible, p.id + ': "' + f.label + '" was only read in search results, so it is Possible at most until a page has been opened'); need(!seen.every(x => x === 'search' || x === 'index') || f.conf !== 'Confirmed', p.id + ': "' + f.label + '" was only seen in an index, so it cannot be Confirmed by that alone'); }
      need(!f.place || d.places[f.place], p.id + ': unknown place ' + f.place);
      need(!f.date || f.sort || /unknown|undated/i.test(f.date), p.id + ': cannot find a year in the date "' + f.date + '"');
    }
    for (const t of p.times || []) need(t.text && d.sources[t.src], p.id + ': background about their times needs a source');
    for (const r of [p.father, p.mother, p.maybe?.father, p.maybe?.mother, ...p.spouse]) need(!r || P.has(r), p.id + ': unknown relative ' + r);
    // Only Confirmed and Strong parents may be in the main tree. Possible ones go in "maybe", with a note on what would prove them.
    if (p.father || p.mother) need(['Confirmed', 'Strong'].includes(p.parentLink) || ['father', 'mother'].every(k => !p[k] || p[k + 'Link']), p.id + ': parents in the main tree need "parentLink": Confirmed or Strong. Put a less certain parent in "maybe"');
    for (const k of ['father', 'mother']) {
      if (p[k + 'Link']) need(p[k] && ['Confirmed', 'Strong'].includes(p[k + 'Link']), p.id + ': ' + k + 'Link needs a ' + k + ' and a Confirmed or Strong grade');
      if (p.maybe?.[k]) { const q = P.get(p.maybe[k]); need(!p[k], p.id + ': has both a proven and a possible ' + k); need(q?.link === 'Possible' || d.people.some(c => c[k] === q?.id), q?.id + ': a possible parent must be graded Possible, unless proven as another child’s parent'); need(q?.proof || p.proof, p.id + ': say what would prove the ' + k + ' link, in "proof"'); need(!q || q.facts.length, q?.id + ': a possible parent needs at least one fact with a source'); }
      if (p[k]) need(['Confirmed', 'Strong'].includes(P.get(p[k])?.link), p.id + ': the ' + k + ' ' + p[k] + ' is not Confirmed or Strong');
    }
    need(!(p.father && p.father === p.mother), p.id + ': the same person is both parents');
  }
  // Nobody can be their own ancestor.
  const state = new Map(), climb = id => { if (state.get(id) === 2) return; if (state.get(id) === 1) { need(false, id + ': is their own ancestor'); return; } state.set(id, 1); const p = P.get(id); for (const k of [p?.father, p?.mother, p?.maybe?.father, p?.maybe?.mother]) if (k && P.has(k)) climb(k); state.set(id, 2); };
  for (const p of d.people) climb(p.id);
  const loop = wrong.some(w => w.endsWith('own ancestor'));
  // Ages must be possible. An imported or remembered date that cannot be right is a warning, because nobody has checked it yet.
  const when = (p, re, all) => p.facts.filter(f => re.test(f.label) && /^\d{4}/.test(f.sort) && (all || f.conf !== 'Unconfirmed')).map(f => +f.sort.slice(0, 4)).sort((a, b) => a - b)[0];
  for (const [all, say] of [[false, need], [true, hint]]) for (const p of d.people) {
    const b = when(p, BIRTH, all), x = when(p, DEATH, all), seen = new Set(wrong), tell = (ok, what) => { if (!ok && !seen.has(what)) say(false, what); };
    if (b && x) tell(x >= b && x - b <= 110, p.id + ': lived from ' + b + ' to ' + x);
    for (const [k, lo, hi, after] of [['father', 14, 80, 1], ['mother', 13, 52, 0]]) { const q = P.get(p[k] || p.maybe?.[k]); if (!q || !b) continue; const qb = when(q, BIRTH, all), qd = when(q, DEATH, all);
      if (qb) tell(b - qb >= lo && b - qb <= hi, p.id + ': their ' + k + ' ' + q.id + ' would have been ' + (b - qb)); if (qd) tell(b <= qd + after, p.id + ': born ' + b + ', after their ' + k + ' ' + q.id + ' died in ' + qd); }
  }
  // Records, pictures and stories.
  for (const [k, s] of Object.entries(d.sources)) need(!s.seen || SEEN.includes(s.seen), 'source ' + k + ': "seen" must be original, copy, index or search');
  for (const a of d.artifacts) {
    need(/^[\w-]+$/.test(a.id || ''), 'a record needs an id made of plain letters, numbers, - and _: ' + (a.id || a.title)); need(a.title, a.id + ': needs a title'); need(d.sources[a.src], a.id + ': unknown source ' + a.src); need(a.kind, a.id + ': needs a "kind", such as Marriages');
    need(a.rows.length && a.analysis, a.id + ': needs "rows" (what it says) and "analysis" (what it tells us)'); need(a.people.length, a.id + ': needs at least one person');
    for (const x of a.people) need(P.has(x), a.id + ': unknown person ' + x); for (const [id, i] of Object.entries(a.shows || {})) need(a.people.includes(id) && a.img?.[i], a.id + ': "shows" needs a person on the record and one of its images');
  }
  for (const [k, x] of Object.entries(d.pictures)) {
    need(x.title, 'picture ' + k + ': needs a title'); need(x.lic, 'picture ' + k + ': needs "lic". For a photo your family owns, write "Kept here for the family"'); need(x.url || /^(Kept here|Made for)/.test(x.lic), 'picture ' + k + ': say where it came from, in "url"'); need(!/^CC BY/.test(x.lic) || (x.by && x.lurl), 'picture ' + k + ': this licence needs the maker ("by") and a link to the licence ("lurl")');
    need(!x.place || d.places[x.place], 'picture ' + k + ': unknown place ' + x.place); for (const p of x.people) need(P.has(p), 'picture ' + k + ': unknown person ' + p);
  }
  for (const p of d.people) need(!p.top || d.pictures[p.top]?.people.includes(p.id) || d.pictures[p.top]?.of?.includes(p.id), p.id + ': "top" must be a picture of or about this person, and ' + p.top + ' is not');
  for (const p of d.people) for (const h of p.hear || []) need(h.title && h.text && h.file && existsSync(join(folder, 'sounds', h.file)) && (!h.poster || existsSync(join(folder, 'sounds', h.poster))), p.id + ': a recording needs a file in sounds/, a title and "text" saying what it is');
  for (const c of d.chapters) {
    need(/^[\w-]+$/.test(c.id || ''), 'a story needs an id made of plain letters, numbers, - and _: ' + (c.id || c.title)); need(c.title && c.paras.length, c.id + ': needs a title and paragraphs, "paras"'); hint(c.dek && c.when, c.id + ': a one-line summary ("dek") and dates ("when") help people choose it');
    for (const m of c.paras.join(' ').matchAll(/\[\[(\w+)\|/g)) need(P.has(m[1]), c.id + ': unknown person ' + m[1]); need(!c.shot || d.pictures[c.shot], c.id + ': unknown picture ' + c.shot); for (const [i, k] of c.pics || []) need(c.paras[i] && d.pictures[k], c.id + ': bad picture ' + k); for (const k of c.docs || []) need(d.artifacts.some(a => a.id === k), c.id + ': unknown record ' + k);
    hint(/^(How sure is this\?|How do we know\?) /.test(c.paras.at(-1) || ''), c.id + ': end it with a paragraph that starts “How sure is this?”');
  }
  for (const [what, l] of [['record', d.artifacts], ['story', d.chapters]]) need(new Set(l.map(x => x.id)).size === l.length, 'two of the same ' + what + ' id');
  for (const k of d.meta.best) need(d.artifacts.some(a => a.id === k), 'meta.best: unknown record ' + k);
  for (const n of d.next) need(n.title && n.text, 'a next step needs a title and text');
  for (const g of d.groups) { need(g.id && g.title, 'a group needs an id and a title'); for (const x of g.people) need(P.has(x), 'group ' + g.id + ': unknown person ' + x); }
  for (const l of d.lines) need(/^[a-z0-9]+$/.test(l.id), 'branch ' + l.id + ': its id must be small letters and numbers');
  for (const p of d.people) need(!p.line || d.lines.some(l => l.id === p.line), p.id + ': unknown branch ' + p.line);
  // The card beside a chart is small, and lists births, marriages and deaths above its paragraph.
  const words = s => (s || '').split(/\s+/).length, SAID = [[/\b(?:born|baptised|christened)\b/, /^(?:Born|Birth|Baptised)/], [/\bmarried\b/, /^(?:Married|Marriage)/], [/\b(?:died|buried)\b/, /^(?:Died|Death|Buried)/]];
  for (const p of d.people) { hint(words(p.bio) <= 40 || p.card != null, p.id + ': a story over 40 words needs a short one, "card", for the card beside the charts'); hint(words(p.card) <= 40, p.id + ': the short story, "card", is over 40 words');
    for (const s of (p.card ?? p.bio).match(/[^.!?]+[.!?]*/g) || []) for (const [verb, row] of SAID) { const at = s.search(verb); if (at < 0) continue; for (const f of p.facts.filter(f => row.test(f.label))) { const y = f.date.match(/\b\d{3,4}\b/)?.[0]; hint(!(y && s.slice(at).includes(y)), p.id + ': the card already shows this date, so leave it out of "card": ' + s.trim()); } } }
  const text = JSON.stringify(d); need(!/\b\d{3}-\d{2}-\d{4}\b/.test(text), 'something looks like a US Social Security number. Take it out');
  return loop;
}

/* Everything in one go: what to show, what is wrong and what could be better. */
export function openFamily(folder, { example = false } = {}) {
  const path = join(folder, 'family.json'), settings = readSettings(folder), wrong = [], advice = [], data = readJson(path);
  if (!Array.isArray(data.people)) data.people = [];
  checkSettings(settings, folder, wrong, advice, (data.lines || []).map(l => l.colour).filter(isHex)); if (!example) wrong.push(...exampleTraces(folder, data));
  const P = fillIn(data, folder, settings, wrong, advice); if (P.has(data.meta.root)) check(data, P, folder, wrong, advice);
  if (example) data.meta.example = true; else if (settings.title === DEFAULTS.title && data.people.length > 3) advice.push('the site is still called "' + settings.title + '". Suggest a title of its own, and put it in settings.json');
  return { data, settings, wrong: [...new Set(wrong)], advice: [...new Set(advice)] };
}
export const hasPeople = folder => { const f = join(folder, 'family.json'); return existsSync(f) && (readJson(f).people || []).length > 0; };
