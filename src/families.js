'use strict';
/* Everyone, by family name. #/people shows the families the reader comes from and every name from A to Z. #/people/NAME shows one family. */
const { people, FAMILIES, familyOf, familyKey } = (() => {
/* The name someone was born with. Not everyone has one we know: a wife may only be "Mary, wife of John", and a king has a title instead. Where the name misleads, a person has "family" in family.json: the right name, or "" for a nickname. */
const JOIN = /^(de|du|la|le|von|van|der|den|del|di|da|fitz|ap|ferch)$/i, WIFE = /^[^,]*, (?:(?:first|second|third) )?(?:wife|widow) of /, NUMBER = /^([IVX]+|Jr\.?|Sr\.?|Junior|Senior)$/;
const lastOf = p => {
  if (/^(A|An|The) /.test(p.name)) return ''; const born = p.name.match(/(?:\(|, )(?:born|née) (\p{Lu}[^),]*)/u);
  const w = (born ? 'x ' + born[1] : p.name).replace(/\(.*?\)/g, '').split(',')[0].replace(/^(Sir|Dame|Lady|Lord|Rev\.|Captain|Dr\.?|St) /, '').replace(/ (of|the) .*/, '').trim().split(/\s+/); while (/^(Jr|Sr|Junior|Senior)/.test(w.at(-1))) w.pop(); if (w.length < 2 || NUMBER.test(w.at(-1))) return '';
  let i = w.length - 1; while (i > 1 && JOIN.test(w[i - 1])) i--; return w.slice(i).join(' ');
};
const sure = new Set(F.people.filter(p => !WIFE.test(p.name)).map(lastOf)), NAME = new Map();
const slug = n => plain(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || encodeURIComponent(n.toLowerCase()), sorted = n => plain(n).replace(/^((de|du|la|le|von|van|der|den|del|di|da|fitz|ap|ferch) )+/, '');
function familyOf(p) {
  if (!p) return ''; if (NAME.has(p.id)) return NAME.get(p.id); const own = p.family ?? p.surname ?? (p.lastFirst ? p.name.split(' ')[0] : null); if (own != null) { NAME.set(p.id, own); return own; }
  let n = lastOf(p); if (WIFE.test(p.name) && !sure.has(n)) n = ''; // "wife of John" with only first names before it has no family name
  /* Someone written without a family name, or with her husband's, belongs with her father's family. A living child shown by first name only stays that way. */
  const dad = P.get(p.father), his = n && !(sex(p) === 'f' && (p.spouse || []).some(s => lastOf(P.get(s) || { name: '' }) === n)) || !n && p.alive ? '' : familyOf(dad); if (his) n = his; NAME.set(p.id, n); return n;
}
const isIn = (p, k) => !!p && !!familyOf(p) && slug(familyOf(p)) === k, wed = p => (p.spouse || []).map(s => P.get(s)).filter(Boolean);
const FAMILIES = new Map(); for (const p of F.people) { const n = familyOf(p); if (n) { const k = slug(n); if (!FAMILIES.has(k)) FAMILIES.set(k, { k, n, l: [], wives: [] }); FAMILIES.get(k).l.push(p); } }
/* Someone written with her husband's name, and with no family of her own in the tree, only married in. */
for (const f of FAMILIES.values()) { const l = f.l.filter(p => !(sex(p) === 'f' && wed(p).some(s => isIn(s, f.k)) && ![...parentsOf(p).map(x => x[1]), ...siblings(p)].some(x => isIn(x, f.k)))); if (l.length) { f.wives = f.l.filter(p => !l.includes(p)); f.l = l; } }
const REST = F.people.filter(p => !familyOf(p) && !p.alive); // children shown by first name only aren't missing a name

/* Steps from the reader through parents and children. Possible links come after proven ones, and marriages after both. */
const FAR = new Map(), far1 = p => { if (p === READER) return 0; const r = MINE.role(p); if (!r) return 99; const b = byBirth(READER, p, false), m = b || byBirth(READER, p, true); return m ? m.up + m.down + m.down / 100 + (b ? 0 : 30) : Math.min(98, 60 + MINE.gen(p)); };
const far = p => { if (!FAR.has(p.id)) FAR.set(p.id, far1(p)); return FAR.get(p.id); }, nearest = l => l.reduce((a, b) => far(b) < far(a) ? b : a);
const began = p => { const y = LIFE.get(p.id); return y && !(p.alive && y.openStart) ? y.a : undefined; }, when = l => { const y = l.map(began).filter(Boolean); if (!y.length) return ''; const a = Math.floor(Math.min(...y) / 100), b = Math.floor(Math.max(...y) / 100); return a === b ? a + '00s' : a + '00s to ' + b + '00s'; };
const tie = p => p === READER ? 'Your own name' : relates(p) + (far(p) < 99 && !/ of |’s /.test(relates(p)) ? ', ' + callName(p) : ''), size = n => count1(n, 'person', 'people');

/* ---------- All the families ---------- */
const LEFT = new Map(); let crumb1 = false; // where each page was when someone left it by a link. Back returns there, and so does "All families", but a fresh visit starts at the top
const keep = k => {
  const was = history.state?.fams || (crumb1 && LEFT.get(k)); crumb1 = false;
  if (was) { $$('details', main).forEach((d, i) => { d.open = was.open[i]; }); requestAnimationFrame(() => { $$('a', main).find(a => a.getAttribute('href') === was.href)?.focus({ preventScroll: true }); scrollTo(0, was.y); }); }
  $('.fams', main).addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; const now = { y: scrollY, open: $$('details', main).map(d => d.open), href: a.getAttribute('href') }; LEFT.set(k, now); crumb1 = !!a.closest('.crumbs'); try { history.replaceState({ ...history.state, fams: now }, ''); } catch { } });
};
/* One column for each of the reader's grandparents: their own family, then the families that married into it, nearest first. */
function columns() {
  const me = hasParents(READER) ? READER : START; // someone who married in, and whose own parents aren't here, sees their husband's or wife's
  const whose = me === READER ? 'Your' : callName(me) + '’s', tops = parentsOf(me).flatMap(([k, q]) => { const l = parentsOf(q); return l.length ? l.map(([j, g]) => [g, whose + ' ' + k + '’s ' + j]) : [[q, whose + ' ' + k]]; }); if (!tops.length) return '';
  return (me === READER ? '' : '<h2>The families behind ' + esc(callName(me)) + '</h2>') + '<div class="sides">' + tops.map(([g, who]) => { const seen = new Map(), q = [g], met = new Set(q); for (const x of q) { const n = familyOf(x), k = n && slug(n); if (k && !seen.has(k)) seen.set(k, x); for (const [, y] of parentsOf(x)) if (!met.has(y)) { met.add(y); q.push(y); } }
    const li = ([k, x]) => '<li><a href="#/people/' + k + '"><b>' + esc(FAMILIES.get(k).n) + '</b><small>' + (x === g ? bySex(g, 'His', 'Her', 'Their') + ' own family' : esc(tie(x))) + '</small></a></li>', l = [...seen], more = l.length > 7 ? l.splice(6) : [];
    return '<section style="--c:var(--' + hue(g) + ')"><h2><small>' + esc(who) + '</small>' + esc(g.name) + '</h2><ul>' + l.map(li).join('') + '</ul>' + (more.length ? '<details class="fold"><summary>' + more.length + ' more, further back</summary><ul>' + more.map(li).join('') + '</ul></details>' : '') + '</section>'; }).join('') + '</div>';
}
function all() {
  const by = {}; for (const f of [...FAMILIES.values()].sort((a, b) => sorted(a.n).localeCompare(sorted(b.n)))) (by[sorted(f.n)[0].toUpperCase()] ||= []).push(f); const letters = Object.keys(by);
  main.innerHTML = '<div class="fams"><h1>Families</h1><p class="lede">' + (F.people.length === 1 ? '1 person' : F.people.length.toLocaleString('en') + ' people') + ', with ' + count1(FAMILIES.size, 'family name') + '. Choose a name to meet them.</p><p class="toaz"><button class="btn" data-to="az">Every name, A to Z</button></p>' + columns() +
    '<section class="az"><h2 id="az" tabindex="-1">Every name, A to Z</h2><p class="abc" role="group" aria-label="Jump to a letter">' + letters.map(c => '<button data-to="az-' + c + '">' + c + '</button>').join('') + '</p>' + letters.map(c => '<div class="let"><h3 id="az-' + c + '" tabindex="-1">' + c + '</h3><ul>' + by[c].map(f => '<li><a href="#/people/' + f.k + '">' + esc(f.n) + ' <small>' + f.l.length + '<span class="sr"> ' + (f.l.length === 1 ? 'person' : 'people') + '</span></small></a></li>').join('') + '</ul></div>').join('') + '<p class="up1"><button class="btn" data-to="az">All letters</button></p></section>' +
    (REST.length ? '<p class="rest1"><a class="btn" href="#/people/-">' + size(REST.length) + ' with no family name</a></p>' : '') + '</div>';
  jumping(); keep('');
}

/* ---------- One family ---------- */
const person1 = (p, note) => '<li><a href="#/person/' + p.id + '"><i aria-hidden="true" style="--c:var(--d-' + hue(p) + ')">' + esc(callName(p)[0]) + '</i><span><b>' + esc(p.name) + '</b><small>' + esc(relates(p)) + '</small>' + (note ? '<small>' + esc(note) + '</small>' : '') + '<small>' + esc(listYears(p.years)) + '</small></span></a></li>';
const rows = (l, k) => '<ul class="fam1">' + l.map(p => { const dad = P.get(p.father); return person1(p, k && isIn(dad, k) && !plain(p.name).includes(sorted(familyOf(p))) ? bySex(p, 'Son', 'Daughter', 'Child') + ' of ' + dad.name : ''); }).join('') + '</ul>'; // says why someone with another name is here
/* A shared name isn't proof of a shared family. People are only put together if parents, or brothers and sisters, join them. */
function groups(l) {
  const left = new Set(l), out = [], same = x => x && left.has(x);
  while (left.size) { const q = [left.values().next().value]; left.delete(q[0]); for (const p of q) for (const x of [P.get(p.father), P.get(p.mother), ...(KIDS.get(p.id) || []), ...siblings(p).filter(s => !unsure(p, s))]) if (same(x)) { left.delete(x); q.push(x); } out.push(q); }
  // Two groups can also be joined through someone who went by another name
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) if (out[i].some(a => out[j].some(b => byBirth(a, b, false)))) { out[i].push(...out.splice(j, 1)[0]); j = i; }
  return out.sort((a, b) => far(nearest(a)) - far(nearest(b)) || b.length - a.length);
}
const young = l => [...l].sort((a, b) => (began(b) || 0) - (began(a) || 0)), low = s => s[0].toLowerCase() + s.slice(1);
function centuries(l, k) {
  const by = new Map(); for (const p of young(l)) { const c = began(p) ? Math.floor(began(p) / 100) + '00s' : 'Dates not known'; by.set(c, [...(by.get(c) || []), p]); }
  return [...by].map(([c, m], i) => { const h = by.size > 1 ? c : 'The people'; return l.length > 80 ? '<details class="fold"' + (i ? '' : ' open') + '><summary><h2>' + h + ' <small>' + m.length + '</small></h2></summary>' + rows(m, k) + '</details>' : '<section><h2>' + h + '</h2>' + rows(m, k) + '</section>'; }).join('');
}
/* Where a family lived, and the stories they're in. Families that only share a name each get their own. */
const lived = l => { const n = new Map(); for (const p of l) { const h = HOME(p); if (MAPPED(h) && !OFF.has('places')) n.set(h, (n.get(h) || 0) + 1); } const t = [...n].sort((a, b) => b[1] - a[1]).slice(0, 3); return t.length ? '<p class="homes"><span>Where they lived</span>' + t.map(([h]) => '<a class="btn" href="#/places/@' + h + '">' + esc(town(h)) + '</a>').join('') + '</p>' : ''; };
const told = (l, h) => { const t = OFF.has('stories') ? [] : [...new Set(l.flatMap(p => storiesOf(p)))].slice(0, 3); return t.length ? '<' + h + '>' + (t.length > 1 ? 'Stories' : 'A story') + ' they’re in</' + h + '><ul class="tales">' + t.map(c => '<li><a href="#/stories/' + c.id + '"><b>' + esc(c.title) + '</b><small>' + esc(c.dek) + '</small></a></li>').join('') + '</ul>' : ''; };
/* A parent we think fits, but can't prove, in another group of the same name. */
const guesses = sets => sets.flatMap(g => g.flatMap(p => ['father', 'mother'].map(j => !p[j] && P.get(p.maybe?.[j])).filter(q => q && !g.includes(q) && sets.some(o => o.includes(q))).map(q => esc(p.name) + ' may be ' + esc(q.name) + '’s ' + bySex(p, 'son', 'daughter', 'child')))).slice(0, 2);
function one(k) {
  const crumb = '<div class="fams"><p class="crumbs"><a href="#/people">All families</a></p><h1>';
  if (k === '-' && REST.length) { main.innerHTML = crumb + 'No family name recorded</h1><p class="lede">' + size(REST.length) + '. Some had a title instead. For others, the tree doesn’t have it yet.</p>' + centuries(REST) + '</div>'; return keep(k); }
  const f = FAMILIES.get(k); if (!f) { main.innerHTML = crumb + 'No family by that name</h1><p class="lede">It may be spelled another way. <a href="#/people">See all the families</a>.</p></div>'; return keep(k); }
  const l = f.l, sets = groups(l), many = sets.filter(g => g.length > 1), lone = sets.filter(g => g.length === 1).flat(), p = nearest(l), split = sets.length > 1, may = split ? guesses(sets) : [], wives = [...new Set([...f.wives, ...l.flatMap(wed).filter(s => !isIn(s, k))])];
  main.innerHTML = crumb + 'The ' + esc(f.n) + (split ? ' families' : ' family') + '</h1><p class="lede">' + size(l.length) + (when(l) ? ', ' + when(l) : '') + '. ' + (l.includes(READER) ? 'You’re one of them.' : far(p) < 99 ? 'Nearest to you: <a href="#/person/' + p.id + '">' + esc(p.name) + '</a>, ' + esc(low(relates(p))) + '.' : '') + '</p>' +
    (split ? '<p class="lede">They share a name, but we haven’t proved that these ' + sets.length + (many.length ? ' groups' : ' people') + ' are one family.' + may.map(t => ' ' + t + ', but that isn’t proven yet.').join('') + '</p>' : lived(l) + told(l, 'h2')) +
    (split ? many.map(g => '<section><h2>' + esc(nearest(g).name) + '’s family <small>' + g.length + '</small></h2>' + lived(g) + rows(young(g), k) + told(g, 'h3') + '</section>').join('') + (lone.length ? '<section><h2>' + (many.length ? 'Not joined to anyone else yet' : 'The people') + '</h2>' + rows(young(lone), k) + '</section>' : '') : centuries(l, k)) +
    (wives.length ? '<section><h2>Married into ' + (split ? 'these families' : 'the family') + ' <small>' + wives.length + '</small></h2>' + rows(young(wives)) + '</section>' : '') + '</div>'; keep(k);
}
return { people: k => k ? one(FAMILIES.has(k) ? k : k.toLowerCase()) : all(), FAMILIES, familyOf, familyKey: p => slug(familyOf(p)) };
})();
