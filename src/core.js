'use strict';
/* The family as a graph, and the filters every view shares. Loaded as a plain script so the site opens straight from disk. */
const F = window.FAMILY;
const P = new Map(F.people.map(p => [p.id, p]));
/* The branches of the family, one colour each. The build works them out from the four grandparents, unless the family file names its own. */
const LINES = Object.fromEntries((F.lines || []).map(l => [l.id, l.title])), tone = l => LINES[l] ? 'l-' + l : l === 'ink' || /^l-/.test(l) && LINES[l.slice(2)] ? l : 'living';
/* "Avelar" becomes "Avelar side". A name the family chose, such as "The Cork family", stays as it is. */
const sideOf = l => /\b(side|family|branch)\b/i.test(LINES[l]) ? LINES[l] : LINES[l] + ' side';
const WORD = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
const RANK = { Unconfirmed: 0, Possible: 1, Strong: 2, Confirmed: 3 };
const NOW = +F.meta.updated.slice(0, 4);

/* Three people matter here. The keeper runs the site (meta.root). The reader is whoever is looking, and decides the words. The centre decides the drawing.
   The address can name the other two: ?as=ID&from=ID. Without that, everyone starts from the keeper. */
const KEEPER = P.get(F.meta.root), ASKED = new URLSearchParams(globalThis.location?.search || ''), READER = P.get(ASKED.get('as')) || KEEPER;
const hasParents = p => !!(p.father || p.mother);
/* Someone whose own parents are not in the file starts from a husband's or wife's family instead: the living one, or else the last one listed. */
const START = hasParents(READER) ? READER : (l => l.find(x => x.alive) || l.at(-1) || READER)((READER.spouse || []).map(k => P.get(k)).filter(hasParents));
const ROOT = P.get(ASKED.get('from')) || START, AWAY_FROM_HOME = ROOT !== START;
const callName = p => p.call || (/^(St |A |An )/.test(p.name) ? (/^St /.test(p.name) ? p.name.split(/,? /).slice(0, 2).join(' ') : p.short) : p.name.replace(/^(Sir|Dame|Rev\.) /, '').split(/,? /)[0]); // what a link calls someone. "call" in the data says it when the first word of the name is not it
const YOU = ROOT === READER ? 'you' : callName(ROOT), YOURS = ROOT === READER ? 'your' : YOU + '’s'; // the person in the middle, as the reader would say it
/* The notes and stories were written to the keeper: "you descend from…". That is true of a brother or sister with the same parents, and of nobody else.
   For everyone else those words name the people they are true of. Words inside quotation marks are left alone, because someone else said them. */
const FULL = [KEEPER, ...F.people.filter(p => p !== KEEPER && p.father && p.father === KEEPER.father && p.mother === KEEPER.mother)];
const named = s => { const who = FULL.map(callName).join(' and '); return s.split(/(“[^”]*”)/).map((t, i) => i % 2 ? t : t.replace(/\b(yours|your|you)\b/gi, w => /^you$/i.test(w) ? who : who + '’s')).join(''); };
if (!FULL.includes(READER)) for (const p of F.people) { if (p.bio) p.bio = named(p.bio); if (p.card) p.card = named(p.card); }
/* The stories and the notes on records come a little later than the rest, so they are put right when they arrive, before any page shows them. */
let reworded = FULL.includes(READER);
function reword() { if (reworded || !F.chapters) return; reworded = true;
  for (const p of F.people) if (p.card && p.bio) p.bio = named(p.bio); // the long story arrives late when there is a short one
  for (const c of F.chapters) { c.title = named(c.title); c.dek = c.dek && named(c.dek); c.paras = c.paras.map(named); }
  for (const a of F.artifacts) if (a.analysis) a.analysis = named(a.analysis);
}
/* The address of the site with someone else in the middle, or as someone else. */
const address = (from, as = READER) => { const q = [as !== KEEPER && 'as=' + as.id, from && 'from=' + from.id].filter(Boolean).join('&'); return '?' + q; };

/* A colour is one side of the family. Brothers, sisters, children and their children come from both of the reader's parents, so no one side's colour is true of them: they are grey. The reader is black.
   It goes by the reader, not by whoever is in the middle, so nobody changes colour when the drawing moves. */
let both; const hue = p => { if (p === READER) return 'ink'; if (!both) { both = new Set(); const under = id => { const s = new Set(), l = [id]; while (l.length) for (const k of KIDS.get(l.pop()) || []) if (!s.has(k.id)) { s.add(k.id); l.push(k.id); } return s; }; if (START.father && START.mother) { const m = under(START.mother); for (const id of under(START.father)) if (m.has(id)) both.add(id); } } return both.has(p.id) ? 'living' : tone(p.line); };
const color = p => p === ROOT || p === READER ? 'var(--ink)' : 'var(--' + hue(p) + ')';
const dot = l => '<span class="dot" style="background:var(--' + tone(l) + ')"></span>';
const MEANS = { Confirmed: 'shown by records, or known first-hand by close family', Strong: 'the records or a close relative’s own account fit well, with final proof still to come', Possible: 'a good lead that is not proven yet', Unconfirmed: 'from the family, with no record yet' };
const badge = c => '<span class="badge ' + c + '" title="' + c + ': ' + MEANS[c] + '">' + c + '</span>';
const link = p => '<a href="#/person/' + p.id + '">' + esc(p.name) + '</a>';
const place = k => k ? F.places[k].name : '';
const town = k => place(k).split(',')[0].replace(/ \(.*\)/, '');
const NAMELESS = p => /\b(unknown|not known)\b/i.test(p.name); // a parent who joins two people, but whose name nobody knows
const shortYears = y => y.replace('Dates not yet found', 'dates unknown').replace(' – date of death unknown', ' – ?').replace(/ – no record of a death found| – not found/, ' –').replace('about ', 'c. ').replace('after ', 'aft. ');
const listYears = y => shortYears(y).replace('c. ', 'about ').replace('aft. ', 'after ');
const rich = s => esc(s).replace(/\[\[(\w+)\|([^\]]+)\]\]/g, (_, id, t) => '<a href="#/person/' + id + '">' + t + '</a>');

const KIDS = new Map();
for (const p of F.people) for (const k of ['father', 'mother']) if (p[k]) KIDS.set(p[k], [...(KIDS.get(p[k]) || []), p]);
/* Children whose link to a parent is only possible. */
const MAYBE_KIDS = new Map();
for (const p of F.people) for (const k of ['father', 'mother']) if (!p[k] && p.maybe?.[k]) MAYBE_KIDS.set(p.maybe[k], [...(MAYBE_KIDS.get(p.maybe[k]) || []), p]);
const SIBS = new Map(), siblings = p => { let l = SIBS.get(p.id); if (!l) SIBS.set(p.id, l = [...new Set(['father', 'mother'].flatMap(k => { const id = p[k] || p.maybe?.[k]; return [...(KIDS.get(id) || []), ...(MAYBE_KIDS.get(id) || [])]; }))].filter(x => x !== p)); return l; };
/* Brother or sister only if a possible link holds. */
const unsure = (a, b) => !(a.father && a.father === b.father) && !(a.mother && a.mother === b.mother);
/* A possible parent that the family chose to keep in the main tree ("possibleInTree" in the settings). It is drawn without being asked for, and is a possible link in every other way. */
const keeps = (p, k) => !p[k] && !!p.kept?.includes(k);
const childOf = (p, a) => !!a && (p.father === a.id || p.mother === a.id || (!p.father && p.maybe?.father === a.id) || (!p.mother && p.maybe?.mother === a.id)), genOf = n => Math.floor(Math.log2(n)) + 1;

/* The tree as it looks from one person: every place an ancestor holds, and what everyone else is to them. */
function treeFrom(top) {
  /* 1 is the person in the middle, a father is 2n and a mother 2n + 1. In small villages one couple can hold two places.
     A place reached through a possible parent is marked "maybe". */
  const SPOTS = new Map();
  (function walk(p, n, maybe, away) {
    if (!p) return;
    if (!SPOTS.has(p.id)) SPOTS.set(p.id, []);
    SPOTS.get(p.id).push({ n, maybe, away }); // away: only there through a possible link that is kept out of the main tree
    for (const [k, m] of [['father', 2 * n], ['mother', 2 * n + 1]]) walk(P.get(p[k] || p.maybe?.[k]), m, maybe || (!p[k] && !!p.maybe?.[k]), away || (!p[k] && !keeps(p, k)));
  })(top, 1, false, false);
  const SPOT = new Map([...SPOTS].map(([id, l]) => [id, l.reduce((a, b) => !a || a.maybe > b.maybe || (a.maybe === b.maybe && b.n < a.n) ? b : a, null)])), spot = p => SPOT.get(p.id) || null;
  /* ROLE is one of: root, ancestor, possible, sibling (of the person in the middle or of an ancestor), child (or grandchild, of the person in the middle),
     cousin (a child or grandchild of a sibling) and spouse. ANCHOR is the person they are drawn beside. */
  const ROLE = new Map(), ANCHOR = new Map(), deep = new Map();
  for (const p of F.people) { const s = spot(p); if (s) ROLE.set(p.id, s.n === 1 ? 'root' : s.maybe ? 'possible' : 'ancestor'); }
  for (const p of F.people) if (!ROLE.has(p.id)) {
    const a = siblings(p).filter(x => spot(x)).sort((x, y) => spot(x).n - spot(y).n)[0];
    if (a) { ROLE.set(p.id, spot(a).maybe || unsure(p, a) ? 'possible' : 'sibling'); ANCHOR.set(p.id, a); deep.set(p.id, 0); }
  }
  /* Three generations down from the person in the middle, and two from each brother or sister. */
  for (const q = [[top, 0]]; q.length;) { const [a, d] = q.shift(); if (d < 3) for (const [l, maybe] of [[KIDS, false], [MAYBE_KIDS, true]]) for (const c of l.get(a.id) || []) if (!ROLE.has(c.id)) { ROLE.set(c.id, maybe || ROLE.get(a.id) === 'possible' ? 'possible' : 'child'); ANCHOR.set(c.id, a); q.push([c, d + 1]); } }
  for (const q = F.people.filter(p => deep.has(p.id)); q.length;) { const a = q.shift(), d = deep.get(a.id); if (d < 2) for (const [l, maybe] of [[KIDS, false], [MAYBE_KIDS, true]]) for (const c of l.get(a.id) || []) if (!ROLE.has(c.id)) { ROLE.set(c.id, maybe || ROLE.get(a.id) === 'possible' ? 'possible' : 'cousin'); ANCHOR.set(c.id, a); deep.set(c.id, d + 1); q.push(c); } }
  for (const p of F.people) if (!ROLE.has(p.id)) {
    const a = (p.spouse || []).map(s => P.get(s)).find(x => ROLE.has(x.id));
    if (a) { ROLE.set(p.id, ROLE.get(a.id) === 'possible' ? 'possible' : 'spouse'); ANCHOR.set(p.id, a); }
  }
  /* Generations count backwards: 1 is the person in the middle, 2 their parents, 0 their children. */
  const gen = p => { const s = spot(p), a = ANCHOR.get(p.id); return s ? genOf(s.n) : a ? gen(a) - (childOf(p, a) ? 1 : 0) : 1; };
  /* The way from an ancestor out to someone beside the main line: their brother or sister, then any children, then a husband or wife. */
  const aside = p => { const out = []; while (p && !spot(p)) { out.unshift(p); p = ANCHOR.get(p.id); } return { base: p, out }; };
  /* Whether someone belongs in the main tree: nothing on the way to them is a possible link that is kept out of it. */
  const same = (a, b) => ['father', 'mother'].some(k => { const x = a[k] || (keeps(a, k) && a.maybe[k]), y = b[k] || (keeps(b, k) && b.maybe[k]); return x && x === y; }), under = (c, a) => ['father', 'mother'].some(k => (c[k] || (keeps(c, k) && c.maybe[k])) === a.id);
  const inTree = p => { if (spot(p)) return SPOTS.get(p.id).some(s => !s.away); const a = ANCHOR.get(p.id); return !!a && inTree(a) && (under(p, a) || same(p, a) || (p.spouse || []).includes(a.id)); };
  return { top, SPOTS, spot, ROLE, ANCHOR, role: p => ROLE.get(p.id), gen, aside, inTree };
}
/* The keeper's tree settles grades and guessed dates, so that they never depend on who is looking. MINE is the reader's own, for the words. */
const KEPT = treeFrom(KEEPER), MINE = READER === KEEPER ? KEPT : treeFrom(READER), SHOWN = ROOT === READER ? MINE : ROOT === KEEPER ? KEPT : treeFrom(ROOT);
const { SPOTS, spot, ROLE, ANCHOR, role, gen, aside, inTree } = SHOWN;

/* A proven ancestor's label is the grade of the link to their own child, so the two can never disagree. */
const gradeOf = (child, k) => child[k] ? child[k + 'Link'] || child.parentLink || P.get(child[k]).link : 'Possible';
{ const own = new Map(); for (const [id, l] of KEPT.SPOTS) if (l.some(s => !s.maybe && s.n > 1)) own.set(id, KIDS.get(id).filter(c => KEPT.SPOTS.get(c.id)?.some(s => !s.maybe)).map(c => gradeOf(c, c.father === id ? 'father' : 'mother')).reduce((a, b) => RANK[b] > RANK[a] ? b : a));
  for (const [id, g] of own) P.get(id).link = g; }
/* Someone who is in the tree only through a possible link is Possible, even if proven as another child's parent. */
for (const p of F.people) for (const id of Object.values(p.maybe || {})) if (KEPT.SPOTS.get(id)?.every(s => s.maybe)) { const q = P.get(id); q.asKin = q.asKin || q.link; q.link = 'Possible'; } // asKin: the grade of their ties to their own family, which the doubt does not touch

const TOP = Math.max(...F.people.filter(p => ['root', 'ancestor'].includes(role(p))).map(gen));
const sex = p => { if (p.sex) return p.sex; const s = KEPT.spot(p); return s && s.n > 1 ? (s.n % 2 ? 'f' : 'm') : (KIDS.get(p.id) || []).some(k => k.father === p.id) ? 'm' : (KIDS.get(p.id) || []).length ? 'f' : ''; };

const times = (k, word) => k < 1 ? word : k === 1 ? 'great-' + word : k + '× great-' + word;
const GENERATION = g => g < 0 ? (g < -1 ? 'Great-grandchildren' : 'Grandchildren') + '’s generation' : g === 0 ? 'Children, nieces and nephews' : g === 1 ? YOURS[0].toUpperCase() + YOURS.slice(1) + ' generation' : g === 2 ? 'Parents, aunts and uncles' : g === 3 ? 'Grandparents’ generation' : (g === 4 ? 'Great-' : (g - 3) + '× great-') + 'grandparents’ generation';

/* How any two people are related: by birth if they share an ancestor, otherwise through marriages. Used by the Family and Tree views. */
const bySex = (p, m, f, u) => ({ m, f }[sex(p)] || u), NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const parentsOf = (p, maybe) => ['father', 'mother'].map(k => [k, P.get(p[k] || (maybe && p.maybe?.[k]) || '')]).filter(x => x[1]);
/* The parents to draw now: those in the main tree, and the rest if possible links are showing. */
const parentsNow = p => ['father', 'mother'].map(k => [k, P.get(p[k] || ((S.maybe || keeps(p, k)) && p.maybe?.[k]) || '')]).filter(x => x[1]);
const wedded = p => [...new Set([...(p.spouse || []), ...(KIDS.get(p.id) || []).flatMap(c => [c.father, c.mother])])].map(k => P.get(k)).filter(x => x && x !== p);
/* What someone is called: "up" steps from the first person to the ancestor they share, then "down" steps to the second. */
function kinWord(up, down, p, half) {
  if (!down) return up === 1 ? bySex(p, 'father', 'mother', 'parent') : times(up - 2, bySex(p, 'grandfather', 'grandmother', 'grandparent'));
  if (!up) return down === 1 ? bySex(p, 'son', 'daughter', 'child') : times(down - 2, bySex(p, 'grandson', 'granddaughter', 'grandchild'));
  const h = half ? 'half-' : '';
  if (up === 1 && down === 1) return h + bySex(p, 'brother', 'sister', 'brother or sister');
  if (down === 1) return h + times(up - 2, bySex(p, 'uncle', 'aunt', 'aunt or uncle'));
  if (up === 1) return h + times(down - 2, bySex(p, 'nephew', 'niece', 'niece or nephew'));
  const n = Math.min(up, down) - 1, gap = Math.abs(up - down); return h + (NTH[n] || n + 'th') + ' cousin' + (gap ? ' ' + (['', 'once', 'twice'][gap] || gap + ' times') + ' removed' : '');
}
const CLIMBS = new Map();
function byBirth(a, b, maybe) {
  const climb = p => { const key = p.id + !!maybe; if (!CLIMBS.has(key)) CLIMBS.set(key, climb1(p)); return CLIMBS.get(key); }, climb1 = p => { const m = new Map([[p.id, { d: 0 }]]), q = [p]; for (const x of q) for (const [k, y] of parentsOf(x, maybe)) if (!m.has(y.id)) { m.set(y.id, { d: m.get(x.id).d + 1, from: x, k }); q.push(y); } return m; }, A = climb(a), B = climb(b);
  // A direct ancestor comes first: cousins married, so the same person can also be an ancestor's sister.
  const top = A.has(b.id) ? b.id : B.has(a.id) ? a.id : [...A.keys()].filter(k => B.has(k)).sort((x, y) => A.get(x).d + B.get(x).d - A.get(y).d - B.get(y).d)[0]; if (!top) return null;
  const line = (m, id) => { const out = []; for (let x = m.get(id), up = P.get(id); x.from; up = x.from, x = m.get(x.from.id)) out.push({ up, down: x.from, k: x.k, conf: gradeOf(x.from, x.k) }); return out; }, ups = line(A, top).reverse(), downs = line(B, top), ca = ups.at(-1)?.down, cb = downs[0]?.down;
  return { up: ups.length, down: downs.length, half: !!(ca && cb && ca.father && ca.mother && cb.father && cb.mother && (ca.father !== cb.father || ca.mother !== cb.mother)),
    steps: [...ups.map(s => ({ a: s.down, b: s.up, word: s.k, conf: s.conf })), ...downs.map(s => ({ a: s.up, b: s.down, word: kinWord(0, 1, s.down), conf: s.conf }))] };
}
const wife = p => bySex(p, 'husband', 'wife', 'husband or wife'), IN_LAW = /^(father|mother|parent|brother|sister|brother or sister)$/, poss = p => p === READER ? 'your' : p.name + '’s';
/* What the reader calls someone. By birth: "Your father". Through one marriage: "Your husband’s father", "Your sister-in-law" or "Maria’s sister". Any further: "Related by marriage". */
function relation(p) {
  const { spot, role, gen, ANCHOR } = MINE, r = role(p), s = spot(p), maybe = r === 'possible' ? 'possible ' : '', by = (m, f, u) => bySex(p, m, f, u), up = t => t[0].toUpperCase() + t.slice(1);
  if (p === READER) return 'This is you';
  if (s) { const g = genOf(s.n), w = s.n % 2 ? 'mother' : 'father'; return 'Your ' + (s.maybe ? 'possible ' : '') + (g === 2 ? w : times(g - 3, 'grand' + w)); }
  const a = ANCHOR.get(p.id), blood = q => byBirth(q, p, false) || byBirth(q, p, true);
  if (r && childOf(p, a)) { const b = byBirth(READER, p, r === 'possible'); return 'Your ' + maybe + kinWord(b.up, b.down, p, b.half); }
  if (r && siblings(p).includes(a)) { const g = gen(a), half = a.father && a.mother && p.father && p.mother && (a.father !== p.father || a.mother !== p.mother) ? 'half-' : '';
    return 'Your ' + maybe + (g === 1 ? half + by('brother', 'sister', 'brother or sister') : half + times(g - 2, by('uncle', 'aunt', 'aunt or uncle'))); }
  if (r) { if (a === READER) return 'Your ' + wife(p); // a husband or wife
    if (ANCHOR.get(a.id) === READER && childOf(a, READER)) return 'Your ' + by('son', 'daughter', 'child') + '-in-law';
    if (ANCHOR.get(a.id) === READER && siblings(a).includes(READER)) return 'Your ' + by('brother', 'sister', 'brother or sister') + '-in-law';
    return up(wife(p)) + ' of ' + a.name; }
  const far = blood(READER); if (far) return 'Your ' + (byBirth(READER, p, false) ? '' : 'possible ') + kinWord(far.up, far.down, p, far.half);
  // Through one marriage: the reader's own first, then whichever is nearest.
  let best = null; for (const [y, d] of JOINS) { const b = blood(y); if (b && (!best || d * 100 + b.up + b.down < best.n)) best = { y, b, n: d * 100 + b.up + b.down }; }
  if (!best) return 'Related by marriage';
  const { y, b } = best, word = (byBirth(y, p, false) ? '' : 'possible ') + kinWord(b.up, b.down, p, b.half);
  return ANCHOR.get(y.id) !== READER ? callName(y) + '’s ' + word : /^(brother|sister|brother or sister)$/.test(word) ? 'Your ' + word + '-in-law' : /^(son|daughter|child)$/.test(word) ? 'Your step' + word : 'Your ' + wife(y) + '’s ' + word;
}
/* Everyone who married into the reader's family and has relatives of their own in the file, with how far away the marriage is. */
const JOINS = F.people.filter(p => MINE.role(p) === 'spouse' && MINE.role(MINE.ANCHOR.get(p.id)) !== 'spouse' && (hasParents(p) || p.maybe || (KIDS.get(p.id) || []).length)).map(p => { const a = MINE.ANCHOR.get(p.id), b = a === READER ? null : byBirth(READER, a, false); return [p, b ? b.up + b.down : 0]; });
const SAID = new Map(), relates = p => { if (!SAID.has(p.id)) SAID.set(p.id, relation(p)); return SAID.get(p.id); };
/* "b was the … of a", with every step between them. The reader is always "you". */
function kin(a, b) {
  const B = b === READER ? 'You' : b.name, A = a === READER ? 'you' : a.name, was = b === READER ? ' are ' : b.alive ? ' is ' : ' was ', done = (text, steps) => ({ text: text[0].toUpperCase() + text.slice(1), steps, weak: steps.reduce((m, s) => !m || RANK[s.conf] < RANK[m.conf] ? s : m, null) }), wed = (x, y) => ({ a: x, b: y, word: (x.spouse || []).includes(y.id) ? wife(y) : 'child’s other parent', conf: RANK[x.asKin || x.link] < RANK[y.asKin || y.link] ? x.asKin || x.link : y.asKin || y.link });
  if ((a.spouse || []).includes(b.id)) return done(B + was + poss(a) + ' ' + wife(b) + '.', [wed(a, b)]);
  const blood = byBirth(a, b, false) || byBirth(a, b, true); if (blood) return done(B + was + poss(a) + ' ' + kinWord(blood.up, blood.down, b, blood.half) + '.', blood.steps);
  // The fewest marriages, then the fewest steps. After going down to a child, the way never goes up again without a marriage.
  const best = new Map([[a.id + '|0', { cost: 0, p: a, low: 0 }]]), open = [best.get(a.id + '|0')]; let end = null;
  while (open.length) { open.sort((x, y) => x.cost - y.cost); const x = open.shift(); if (x.done) continue; x.done = true; if (x.p === b) { end = x; break; }
    const next = [...(x.low ? [] : parentsOf(x.p, true).map(([k, y]) => [y, 1, 0, null])), ...[...(KIDS.get(x.p.id) || []), ...F.people.filter(y => y.maybe && Object.values(y.maybe).includes(x.p.id))].map(y => [y, 1, 1, null]), ...wedded(x.p).map(y => [y, 40, 0, x.p])];
    for (const [y, c, low, via] of next) { const key = y.id + '|' + low, cost = x.cost + c; if (!best.has(key) || cost < best.get(key).cost) { const n = { cost, p: y, low, from: x, via }; best.set(key, n); open.push(n); } } }
  if (!end) return null;
  const legs = []; let last = b; for (let x = end; x; x = x.from) if (x.via || !x.from) { legs.unshift([x.p, last]); last = x.via; }
  const born = legs.map(([x, y]) => x === y ? { up: 0, down: 0, steps: [] } : byBirth(x, y, false) || byBirth(x, y, true)), steps = born.flatMap((l, i) => [...l.steps, ...(i < legs.length - 1 ? [wed(legs[i][1], legs[i + 1][0])] : [])]);
  const say = (l, p) => l.up || l.down ? kinWord(l.up, l.down, p, l.half) : '';
  if (legs.length > 2) return done(B + ' and ' + A + ' are joined through ' + (WORD[legs.length - 1] || legs.length - 1).toLowerCase() + ' marriages.', steps);
  const X = legs[0][1], Y = legs[1][0], mine = say(born[0], X), theirs = say(born[1], b), married = (X.spouse || []).includes(Y.id), tie = married ? wife(b) : 'partner'; let text;
  if (!mine) text = married && IN_LAW.test(theirs) ? poss(a) + ' ' + theirs + '-in-law' : married && /^(son|daughter|child)$/.test(theirs) && b.father && b.mother ? poss(a) + ' step' + theirs : 'the ' + theirs + ' of ' + poss(a) + ' ' + (married ? wife(Y) : 'partner') + ', ' + Y.name;
  else if (!theirs) text = married && /^(son|daughter|child)$/.test(mine) ? poss(a) + ' ' + bySex(b, 'son', 'daughter', 'child') + '-in-law' : married && /^(half-)?(brother|sister)$/.test(mine) ? poss(a) + ' ' + bySex(b, 'brother', 'sister', 'brother or sister') + '-in-law' : married && /^(father|mother)$/.test(mine) && a.father && a.mother ? poss(a) + ' step' + bySex(b, 'father', 'mother', 'parent') : 'the ' + tie + ' of ' + poss(a) + ' ' + mine + ', ' + X.name;
  else text = 'the ' + theirs + ' of ' + Y.name + ', ' + (married ? 'who married ' : 'partner of ') + poss(a) + ' ' + mine + ', ' + X.name;
  return done(B + was + text + '.', steps);
}
/* Someone's closest family, each with the word for them. */
const closeFamily = p => [...parentsNow(p).map(([k, x]) => [x, p[k] ? k : 'possible ' + k]), ...(p.spouse || []).map(k => P.get(k)).filter(Boolean).map(x => [x, wife(x)]), ...siblings(p).filter(x => S.maybe || !unsure(p, x) || parentsNow(p).some(([k, q]) => parentsNow(x).some(([j, r]) => j === k && r === q))).map(x => [x, (unsure(p, x) ? 'possible ' : '') + kinWord(1, 1, x, !!(p.father && p.mother && x.father && x.mother && (p.father !== x.father || p.mother !== x.mother)))]), ...(KIDS.get(p.id) || []).map(x => [x, kinWord(0, 1, x)]), ...(MAYBE_KIDS.get(p.id) || []).filter(x => parentsNow(x).some(([, q]) => q === p)).map(x => [x, 'possible ' + kinWord(0, 1, x)])];

/* Birth and death years, with flags for the ends that no record gives. */
const life = p => {
  const yr = f => +f.sort.slice(0, 4), fs = p.facts.filter(f => /^\d{4}/.test(f.sort)), find = re => fs.filter(f => re.test(f.label)).map(yr).sort((a, b) => a - b);
  const born = find(/^(Born|Birth registered|Baptised)/)[0], died = find(/^(Died|Death registered|Buried)/)[0], all = fs.filter(f => f.conf !== 'Unconfirmed').map(yr);
  if (!all.length && !born) return null;
  const said = +(p.years.match(/^(?:about )?(\d{4})/) || [])[1]; // an age given later, as in "about 1799"
  return { a: born ?? (said || Math.min(...all)), b: p.alive ? NOW : died ?? Math.max(...all, born ?? 0), openStart: !born, openEnd: !p.alive && !died };
};
const LIFE = new Map(F.people.map(p => [p.id, life(p)]));
/* Someone with no dates is placed about thirty years from their nearest dated relative, for "Play the years" only. */
const bornAbout = p => LIFE.get(p.id)?.a ?? (() => { const k = (KIDS.get(p.id) || []).map(x => LIFE.get(x.id)?.a).filter(Boolean); return k.length ? Math.min(...k) - 28 : NOW - 28 * (KEPT.gen(p) - 1); })();
/* Some places have no position yet. They are named in the text and left off the map. */
const MAPPED = k => !!k && F.places[k]?.lat != null;
const HOME = p => { const fs = p.facts.filter(f => f.place && f.conf !== 'Unconfirmed').sort((a, b) => a.sort.localeCompare(b.sort)); return (fs.find(f => /^(Born|Birth registered|Baptised)/.test(f.label)) || fs[0])?.place; };

/* Everywhere a record puts someone, and when. They stay at each step until the next one, or until they die. */
const PLACED = new Map(F.people.map(p => [p.id, [...new Set(p.facts.filter(f => MAPPED(f.place) && f.conf !== 'Unconfirmed').map(f => f.place))]]));
/* Being named in someone else's will or certificate does not show where a person was, so it only counts when there is nothing better. */
const AWAY = /^(Named|Left)/;
const STEPS = new Map(F.people.map(p => { const out = [], end = LIFE.get(p.id)?.b ?? 0;
  const at = p.facts.filter(f => MAPPED(f.place) && f.conf !== 'Unconfirmed' && /^\d{4}/.test(f.sort)), sure = at.filter(f => !AWAY.test(f.label));
  for (const f of (sure.length ? sure : at).sort((a, b) => a.sort.localeCompare(b.sort))) { const y = +f.sort.slice(0, 4); if (y <= end && out.at(-1)?.k !== f.place) out.push({ k: f.place, y }); }
  return [p.id, out]; }));
const MOVES = F.people.flatMap(p => STEPS.get(p.id).slice(1).map((s, i) => ({ p, a: STEPS.get(p.id)[i].k, b: s.k, y: s.y })));
const areaOf = k => F.places[k].region || F.places[k].country;

/* Groups: hand-made ones from the data, then one for each county or country with enough people. */
const REGIONS = (() => { const m = new Map();
  for (const p of F.people) for (const r of new Set(PLACED.get(p.id).map(areaOf))) m.set(r, [...(m.get(r) || []), p.id]);
  return [...m].filter(([, l]) => l.length > 4).sort((a, b) => b[1].length - a[1].length).map(([title, people]) => ({ id: 'at-' + title.replace(/\W+/g, ''), title, head: 'Where they lived', people })); })();
const GROUPS = [...(F.groups || []), ...REGIONS];

/* The shared filters are in S, in draw.js. A group keeps its people and the line that joins them to the centre. */
const lineDown = p => { const out = []; for (const s of SPOTS.get(aside(p).base?.id) || []) for (let n = s.n; n >= 1; n = Math.floor(n / 2)) out.push(n); return out; };
let GROUP_N = null, GROUP_ID = null;
function setGroup(id) { S.group = id; const g = GROUPS.find(x => x.id === id); GROUP_ID = g && new Set(g.people); GROUP_N = g && new Set(g.people.flatMap(k => lineDown(P.get(k)))); }
const allowed = p => { const r = role(p); return !!r && (r !== 'possible' || S.maybe || inTree(p)) && (S.all || r === 'root' || !!spot(p)); };
const inGroup = p => !GROUP_ID || GROUP_ID.has(p.id) || (SPOTS.get(p.id) || []).some(s => GROUP_N.has(s.n));
const shown = p => allowed(p) && inGroup(p);
const count = v => F.people.filter(p => shown(p) && (v !== 'fan' || spot(p))).length;

const EVENTS = (() => { const m = new Map();
  for (const p of F.people) for (const f of p.facts) { if (!f.date) continue;
    const k = f.sort + '|' + (f.label.startsWith('Married') ? [p.id, ...(p.spouse || [])].sort().join() : p.id + f.label);
    if (m.has(k)) m.get(k).who.push(p); else m.set(k, { ...f, who: [p] }); }
  return [...m.values()].sort((a, b) => a.sort.localeCompare(b.sort)); })();
const evText = e => e.who.length > 1 ? e.who.map(link).join(' and ') + ' married' : link(e.who[0]) + ': ' + esc(e.label);
