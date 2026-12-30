'use strict';
/* Family, Lifelines and Places. Family is drawn by rings() in draw.js, which also has the dragging and zooming. Tree and Fan are in branch.js. */

/* ---------- The shared layout ---------- */
/* Each ancestor gets a share of the width according to how many people stand behind them, so long lines get room and short ones stay visible. */
function layout(withSiblings = true, shown = allowed, even = 1) {
  const make = (p, n, maybe) => {
    const t = { p, n, maybe, g: genOf(n), up: [], sibs: withSiblings ? siblings(p).filter(x => !spot(x) && shown(x) && ANCHOR.get(x.id) === p) : [] };
    if (n > 1 && spot(p).n !== n) t.sibs = []; // shown once only, where someone holds two places
    t.sibs.sort((a, b) => bornAbout(a) - bornAbout(b));
    for (const [k, m] of [['father', 2 * n], ['mother', 2 * n + 1]]) { const q = P.get(p[k] || p.maybe?.[k]); if (q && shown(q)) t.up.push(make(q, m, maybe || !p[k])); }
    t.w = Math.max(1 + .4 * t.sibs.length, t.up.reduce((s, x) => s + x.w, 0)); return t; };
  const all = [], place = (t, a0, a1) => { t.a0 = a0; t.a1 = a1; t.a = (a0 + a1) / 2; all.push(t); if (!t.up.length) return;
    const least = t.g === 1 ? .24 : t.g === 2 ? .2 : 0, share = x => Math.pow(x.w, even), sum = t.up.reduce((s, x) => s + share(x), 0);
    let part = t.up.map(x => Math.max(least, share(x) / sum)); const k = part.reduce((a, b) => a + b); part = part.map(x => x / k);
    let at = a0; t.up.forEach((x, i) => { place(x, at, at + part[i] * (a1 - a0)); x.down = t; at += part[i] * (a1 - a0); }); };
  const top = make(ROOT, 1, false); place(top, 0, 1);
  return { top, all, deep: Math.max(...all.map(t => t.g)) };
}
/* Who is drawn below or beside someone who is not an ancestor: their husband or wife, and their children. */
const wedTo = p => (p.spouse || []).map(k => P.get(k)).filter(z => z && allowed(z) && !spot(z) && ANCHOR.get(z.id) === p);
const under = p => [...(KIDS.get(p.id) || []), ...(MAYBE_KIDS.get(p.id) || [])].filter(z => allowed(z) && !spot(z) && ANCHOR.get(z.id) === p).sort((a, b) => bornAbout(a) - bornAbout(b));
const cls = (p, maybe) => (inGroup(p) ? '' : ' dim') + (maybe || role(p) === 'possible' ? ' maybe' : '') + (p.link === 'Confirmed' ? '' : ' lessure');

/* ---------- Family: where everyone goes on the rings ---------- */
/* Each grandparent's family gets a quarter of the circle, however long its line is. Further out, room goes to whoever needs it.
   Cousins married, so some people are reached by several routes. They are drawn once, at the nearest, and the other routes join them there. */
function ringLayout() {
  const met = new Map(), node = (p, n, maybe, down) => { const t = { p, n, maybe, g: down ? down.g + 1 : 1, down, up: [], also: [], sibs: [] }; met.set(p.id, t); return t; }, top = node(ROOT, 1, false, null), all = [top];
  for (const t of all) for (const [k, m] of [['father', 2 * t.n], ['mother', 2 * t.n + 1]]) { const q = P.get(t.p[k] || t.p.maybe?.[k]); if (!q || !allowed(q)) continue; const maybe = t.maybe || !t.p[k];
    if (met.has(q.id)) t.also.push({ t: met.get(q.id), maybe }); else { const x = node(q, m, maybe, t); t.up.push(x); all.push(x); } }
  for (const t of all) t.sibs = siblings(t.p).filter(x => !spot(x) && allowed(x) && ANCHOR.get(x.id) === t.p).sort((a, b) => bornAbout(a) - bornAbout(b));
  /* Brothers and sisters stand either side of the person in the middle. Everyone's children, nieces, nephews and grandchildren fan out below, in a gap left between the two sides of the family. */
  const beside = top.sibs.map((p, k) => ({ p, side: k % 2 ? -1 : 1, i: Math.floor(k / 2) })), below = []; let leaves = 0;
  const drop = (p, g, from) => { const kids = under(p), t = { p, g, from, kids: [] }; if (from) below.push(t); for (const c of kids) t.kids.push(drop(c, g + 1, t)); if (from) { if (t.kids.length) t.at = t.kids.reduce((s, x) => s + x.at, 0) / t.kids.length; else t.at = leaves++; } return t; };
  for (const x of [...beside.filter(b => b.side < 0).sort((a, b) => b.i - a.i).map(b => b.p), ROOT, ...beside.filter(b => b.side > 0).map(b => b.p)]) { const t = drop(x, 1, null); t.kids.forEach(k => { k.from = { p: x }; }); }
  const gapped = leaves ? Math.min(.2, .022 + .03 * leaves) : 0; for (const t of below) t.a = leaves > 1 ? (gapped - .022) * (1 - 2 * t.at / (leaves - 1)) : 0;
  const deep = Math.max(...all.map(t => t.g)), R = [0, 0]; for (let g = 2; g <= Math.max(deep + 1, 5); g++) R[g] = R[g - 1] + (g === 2 ? (beside.length || leaves || wedTo(ROOT).length ? 152 : 128) : g < 8 ? 90 : Math.max(44, 90 * Math.pow(.93, g - 7)));
  const row = t => Math.min(Math.ceil(t.sibs.length / 2), t.g < 7 ? 5 : 2);
  for (const t of [...all].reverse()) t.need = Math.max((15 + row(t) * 26) / (2 * Math.PI * Math.max(R[t.g], 40)), t.up.reduce((s, x) => s + x.need, 0));
  (function place(t, a0, a1) { t.a0 = a0; t.a1 = a1;
    if (t.g < 3 && t.up.length === 1) place(t.up[0], a0, a0 + (a1 - a0) * .74); // only one side is known, so it has the room to itself
    else if (t.g < 3) { const mid = (a0 + a1) / 2; for (const x of t.up) x.n % 2 ? place(x, mid, a1) : place(x, a0, mid); }
    else { const sum = t.up.reduce((s, x) => s + x.need, 0), fair = { 3: .5, 4: .35, 5: .25, 6: .15 }[t.g] || 0; let at = a0; for (const x of t.up) { const w = (x.need / sum * (1 - fair) + fair / t.up.length) * (a1 - a0); place(x, at, at + w); at += w; } }
    t.a = t.up.length && t.g > 1 ? t.up.reduce((s, x) => s + x.a, 0) / t.up.length : (a0 + a1) / 2; })(top, gapped, 1 - gapped);
  return { top, all, deep, R, beside, below };
}

/* ---------- Family ---------- */
/* Dots and lines as plain numbers. rings() in draw.js draws them. */
const shade = p => p === ROOT || p === READER ? 'ink' : hue(p);
const flags = (p, maybe) => (inGroup(p) ? 0 : DIM) + (maybe || role(p) === 'possible' ? MAYBE : 0) + (p.link === 'Confirmed' ? 0 : LESS);
function ringModel() {
  const L = ringLayout(), R = L.R, turn = a => Math.PI / 2 + a * 2 * Math.PI, circle = (v, r) => [r * Math.cos(turn(v)), r * Math.sin(turn(v))];
  const at = (a, g, off = 0, row = 0) => { if (g === 1) return [off * 2.2, row * 15 + (off ? 54 : 0)]; const t = turn(a) + off / R[g]; return [(R[g] + row) * Math.cos(t), (R[g] + row) * Math.sin(t)]; };
  const path = l => l.flatMap(p => [n1(p[0]), n1(p[1])]), curve = (t, q) => { const m = (R[t.g] + R[q.g]) / 2; return path([at(t.a, t.g), circle(t.g === 1 ? q.a : t.a, m), circle(q.a, m), at(q.a, q.g)]); };
  const kids1 = L.below.some(b => b.g === 2 && childOf(b.p, ROOT)), kids2 = L.below.some(b => b.g === 2 && !childOf(b.p, ROOT)), below = kids1 && kids2 ? 'Children, nieces and nephews' : kids1 ? 'Children' : kids2 ? 'Nieces and nephews' : '';
  const dots = [], lines = [], POS = new Map(), crowd = L.beside.length || L.below.length;
  // "called" is for those close to the centre: a first name and surname, with no years.
  const node = (p, x, y, r, f, g, maybe, called) => { if (!POS.has(p.id)) POS.set(p.id, [x, y]); const on = inGroup(p), short = called || p === ROOT && crowd ? callName(p) : p.short || p.name;
    dots.push({ id: p.id, x, y, cx: n1(x), cy: n1(y), r, f: f + flags(p, maybe), c: shade(p), born: bornAbout(p), g: GROUP_ID?.has(p.id) ? 3 : g, text: on ? short : '', tight: on && g === 2 && callName(p) !== short ? callName(p) : '', sub: p === READER ? 'You' : called || g === 1 ? null : shortYears(p.years) }); };
  // A line that is not between two rings: to a husband or wife, or down to a child.
  const tie = (p, pts, dim) => lines.push({ p: path(pts), f: dim ? DIM : 0, c: shade(p), born: bornAbout(p), free: true });
  for (const t of L.all) {
    const [x, y] = at(t.a, t.g), r = t.g === 1 ? 11 : t.g < 4 ? 8.5 : t.g < 6 ? 6 : 4.6;
    for (const [q, maybe, also] of [...t.up.map(q => [q, q.maybe, 0]), ...t.also.map(x => [x.t, x.maybe, ALSO])]) lines.push({ p: curve(t, q), f: also + (maybe ? MAYBE : 0) + (inGroup(q.p) ? 0 : DIM), c: shade(q.p), born: bornAbout(t.p), a: dots.length, q });
    t.at = dots.length; node(t.p, x, y, r, 0, t.g, t.maybe);
    if (t.g === 1) { // the person in the middle: husband or wife above, brothers and sisters either side, children below
      wedTo(t.p).forEach((z, j) => { const q = [(j % 2 ? -1 : 1) * Math.ceil(j / 2) * 46, -42]; tie(z, [[x, y], [x, y], q, q]); node(z, ...q, 7.5, WED, 1.5, false, z !== READER); });
      for (const { p: s, side, i } of L.beside) { const q = [side * (76 + (i % 2) * 26), 40 + i * 30]; node(s, ...q, 6.5, SIB, 2, t.maybe, true); wedTo(s).forEach((z, j) => node(z, q[0] + side * 15, q[1] + 6 + j * 11, 4, WED, 2.5, t.maybe, true)); }
      for (const b of L.below) { const near = b.g === 2, q = circle(b.a, R[b.g]), from = POS.get(b.from.p.id), m = (from[1] + q[1]) / 2; tie(b.p, [from, [from[0], m], [q[0], m], q], !inGroup(b.p)); node(b.p, ...q, near ? 7 : 5.5, KID, near ? 2 : 3, false, true); wedTo(b.p).forEach((z, j) => node(z, q[0] + 13, q[1] + 8 + j * 10, 3.6, WED, b.g + 2, false, true)); }
      continue; }
    // Brothers and sisters sit beside their own on the same ring, with a husband or wife just outside.
    const near2 = t.g === 2, gap = near2 ? 17 : 13, room = (t.a1 - t.a0) * 2 * Math.PI * R[t.g] / 2 - 4, per = Math.max(1, Math.floor(room / gap)); let k = 0;
    for (const s of t.sibs) { const side = k % 2 ? -1 : 1, i = Math.floor(k / 2), row = Math.floor(i / per), off = side * (r + 6 + (i % per) * gap), [sx, sy] = at(t.a, t.g, off, row * 13); k++;
      wedTo(s).forEach((z, j) => { const [zx, zy] = at(t.a, t.g, off, row * 13 + 7.5 + j * 5); node(z, zx, zy, near2 ? 3.6 : 2.3, WED, t.g + (t.g < 4 ? 3 : 7), t.maybe); });
      node(s, sx, sy, near2 ? 5.5 : 3.6, SIB, t.g + (t.g < 4 ? 2 : 6), t.maybe);
      // Their children sit just inside them, one ring step nearer the centre.
      (function inward(who, d) { let j = 0; for (const z of under(who)) { const [zx, zy] = at(t.a, t.g, off + side * Math.floor(j / 2) * (near2 ? 15 : 9), row * 13 - d - (j % 2) * (near2 ? 14 : 9)); j++; node(z, zx, zy, near2 ? 4.5 : 3, SIB, t.g + (t.g < 4 ? 2 : 6), t.maybe); wedTo(z).forEach((q, m) => { const [qx, qy] = at(t.a, t.g, off + side * 8, row * 13 - d - 4 - m * 6); node(q, qx, qy, 2.3, WED, t.g + (t.g < 4 ? 3 : 7), t.maybe); }); inward(z, d + (near2 ? 28 : 18)); } })(s, near2 ? 18 : 12); }
    const own = (t.p.spouse || []).map(z => P.get(z)).filter(z => role(z) === 'spouse' && ANCHOR.get(z.id) === t.p && allowed(z) && spot(t.p).n === t.n);
    own.forEach((z, j) => { const [zx, zy] = at(t.a, t.g, 0, r + 6 + j * 6); node(z, zx, zy, 2.3, WED, t.g + 3, t.maybe); });
  }
  for (const l of lines) if (l.q) { l.b = l.q.at; delete l.q; }
  const label = 'Family chart. ' + (ROOT === READER ? 'You are' : ROOT.name + ' is') + ' in the centre and each ring outwards is one generation back.' + (L.below.length ? ' Children are below.' : '') + ' Use the arrow keys to move between people and Enter to open one.';
  return ringBounds({ dots, lines, R, deep: L.deep, group: !!GROUP_ID, root: ROOT.id, below, label, sides: L.all.filter(t => LINES[t.p.line] && (t.g === 3 || t.g === 2 && !t.up.length)).map(t => [tone(t.p.line), sideOf(t.p.line), +turn(t.a).toFixed(4)]), named: dots.filter(d => d.text).length });
}
/* What has been worked out is kept, so going back to a chart does not work it all out again. */
const MODELS = new Map(), kept = (kind, make) => { const k = [kind, S.all, S.maybe, S.group, innerWidth, innerHeight].join('|'); if (!MODELS.has(k)) { if (MODELS.size > 24) MODELS.clear(); MODELS.set(k, make()); } return MODELS.get(k); };
const modelOf = () => kept('family', ringModel), family = (box, open) => rings(box, modelOf(), open);
const whenIdle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(() => f({ timeRemaining: () => 8 }), 60);

/* ---------- Time: one line for each life ---------- */
/* Everyone in order of birth, the latest at the top, so the lines make one sweep from the oldest ancestor up to today. Because of that order, nobody is ever drawn to the left of where a line starts: names go there. */
function timeModel(b0) {
  const L = layout(true, shown), rows = [], first = new Map();
  // Someone reached through several lines is drawn once, at the nearest place.
  for (const q = [L.top]; q.length;) { const t = q.shift(); if (!t || first.has(t.p.id)) continue; first.set(t.p.id, t); q.push(...t.up); }
  const mains = [...first.values()], once = l => l.filter(s => !first.has(s.id) && first.set(s.id, null));
  // Close family brings a husband or wife and children along: brothers and sisters, aunts and uncles, and the person in the middle.
  const along = (s, g) => (g > 2 ? [] : [...wedTo(s), ...under(s).flatMap(c => [c, ...along(c, g)])]).filter(shown);
  for (const t of mains) { rows.push({ p: t.p, g: t.g, maybe: t.maybe, t }); for (const s of once([...t.sibs.flatMap(s => [s, ...along(s, t.g)]), ...(t.g === 1 ? along(t.p, 1) : [])])) rows.push({ p: s, g: t.g + (t.g < 3 ? 1 : 2), maybe: t.maybe, sib: 1 }); }
  const dated = rows.filter(r => LIFE.get(r.p.id)).sort((a, b) => LIFE.get(b.p.id).a - LIFE.get(a.p.id).a || a.g - b.g), big = innerWidth > 900;
  const lo = Math.floor(Math.min(...dated.map(r => LIFE.get(r.p.id).a)) / 50) * 50, hi = NOW + 4, X = y => (y - lo) * (1000 / (hi - lo)), pad = big ? [60, 52, 124 + (REM - 1) * 100, 52] : [20, 20, 100 + (REM - 1) * 30, 16];
  // The closest family get room for a name each, and so does anyone born among them if there is space. Everyone else shares what is left.
  const k = 1000 / Math.max(200, b0.width - pad[1] - pad[3]), H = Math.max(260, b0.height - pad[0] - pad[2]), close = r => r.g < 4, last = dated.findLastIndex(close) + 1, upper = H * (big ? .54 : .62), among = last * (big ? 18 : 16) * REM <= upper, near = r => among ? dated.indexOf(r) < last : close(r), n = dated.filter(near).length, most = 22 * REM, room = Math.min(most, upper / Math.max(1, n)), share = (H - room * n) / Math.max(1, dated.length - n), step = share < room / 2 ? 14 * REM : 0, rest = Math.min(room, share - step / Math.max(1, dated.length - n)); // a small step sets the closest family apart when the rest are packed tightly
  let y = 0, was = true; const bars = dated.map(r => { const l = LIFE.get(r.p.id), h = (near(r) ? room : rest) * k, x = X(l.a); if (was && !near(r)) y += step * k; was = near(r); y += h; return { id: r.p.id, p: r.p, g: r.g, x, e: Math.max(X(l.b), x + 3), y: y - h / 2, h, f: flags(r.p, r.maybe) + (r.sib ? SIB : 0), c: shade(r.p), near: near(r) }; }), of = new Map(bars.map(b => [b.id, b]));
  // Each side of the family is named where its oldest life begins.
  const sides = Object.keys(LINES).map(l => ({ l, b: bars.findLast(b => b.c === tone(l)) })).filter(s => s.b);
  // Further back, one person is named in each stretch: the ancestor we know most about.
  const far = bars.filter(b => !b.near), tall = far.length ? far.at(-1).y - far[0].y : 0, parts = Math.min(9, Math.floor(tall / k / (44 * REM))), marks = new Set();
  for (let i = 0; i < parts; i++) { const l = far.filter(b => !(b.f & (SIB | MAYBE)) && Math.floor((b.y - far[0].y) / (tall + 1) * parts) === i); if (l.length) marks.add(l.reduce((a, b) => b.p.facts.length > a.p.facts.length ? b : a)); }
  const items = bars.map(b => ({ p: b.p, b, g: b.near || marks.has(b) ? Math.min(b.g, 3) : b.g, x: b.x, y: b.y, r: 3, text: b.p.short || b.p.name, sub: null, room: b.h })).sort((a, b) => a.b.near === b.b.near ? a.b.g - b.b.g : a.b.near ? -1 : 1);
  return { bars, of, items, sides, hidden: rows.length - dated.length, lo, hi, H: y, X, pad, k };
}
const timeFor = b => kept('time' + Math.round(b.width) + 'x' + Math.round(b.height), () => timeModel(b));
function time(box, open) {
  const b0 = box.getBoundingClientRect(), { bars, of, items, sides, hidden, lo, hi, H, X, pad, k } = timeFor(b0), big = innerWidth > 900;
  box.innerHTML = '<canvas class="sheet"></canvas><svg class="art" tabindex="0" role="application" aria-label="Lifelines. One line for each life, from birth to death, with the latest born at the top. Use the up and down arrow keys to move between people and Enter to open one."><g class="lbs"></g></svg><p class="sr" aria-live="polite"></p><div class="axis" aria-hidden="true"></div>' + (hidden ? '<p class="aside">' + hidden + (hidden === 1 ? ' person' : ' people') + ' without dates ' + (hidden === 1 ? 'is' : 'are') + ' not shown.</p>' : '');
  const svg = $('svg', box), axis = $('.axis', box), lbs = $('.lbs', box), page = layer($('canvas', box), 'time0'); let hot = null, over = null, on = null, view, said = '', scale = '', years = [];
  // The parents and children of the person picked, joined to them by a thin line.
  const kin = b => [...parentsOf(b.p, S.maybe).map(([, q]) => [of.get(q.id), b]), ...[...(KIDS.get(b.id) || []), ...(S.maybe && MAYBE_KIDS.get(b.id) || [])].map(q => [b, of.get(q.id)])].filter(([a, c]) => a && c);
  // Where the lines around a height start and stop, so that a name beside them is in clear space.
  const clear = (b, d = 9 * REM * view.u) => { const i = bars.indexOf(b); let x = b.x, e = b.e; for (const s of [-1, 1]) for (let j = i + s; bars[j] && Math.abs(bars[j].y - b.y) < d; j += s) { x = Math.min(x, bars[j].x); e = Math.max(e, bars[j].e); } return [x, e]; };
  // The name of a side goes left of its oldest life. Where the page ends first, it goes just above, or after the end of that life.
  const named = ({ l, b }) => { const { u, x0 } = view, text = sideOf(l), fs = 14 * REM, W = (wide(text, true) * fs + fs * 2) * u, T = fs * 1.75 * u, g = 10 * u, at = [[clear(b, T / 2 + 2 * u)[0] - g - W / 2, b.y]], left = Math.max(b.x, x0 + 8 * u), over = bars.findLast(q => q.x > left + W + g); if (over && b.y - over.y < 60 * REM * u) at.push([left + W / 2, Math.min(over.y, b.y - 4 * u) - T / 2]); if (big || (b.y - view.y0) / u < view.h - 130 * REM) at.push([clear(b, T / 2)[1] + g + W / 2, b.y]); if (b.near) at.splice(0, at.length, [clear(b, T / 2)[1] + g + W / 2, b.y]); /* never where the name of someone close goes */ return { side: tone(l), text, at }; };
  const label = () => { if (!view) return; const h = hot || on, lit = of.get(h), words = sides.map(named), dots = lit ? [[lit.e + 14 * view.u, lit.y, 12 * REM]] : []; // nobody else's name goes at the end of the line picked out
    const l = items.map(i => i.p.id === h ? { ...i, g: 0, force: true, sub: shortYears(i.p.years) } : i.p.id === on ? { ...i, g: 1 } : i).sort((a, b) => a.g < 2 || b.g < 2 ? a.g - b.g : 0), t = names(l, view, { words, dots, side: 'start', always: items.length < 80 ? 99 : 3, edge: view.w - 4, ends: i => clear(i.b) }); if (t !== said) { said = t; lbs.innerHTML = t; } };
  const paint = moved => { const l = years, h = of.get(on || hot); if (view) page.paint(view, moved, (x, part) => draw(x, part, l, h)); };
  const draw = (x, { v: { u }, x0, y0, x1, y1 }, years, h) => { x0 -= 2 * u; y0 -= 2 * u; x1 += 2 * u; y1 += 2 * u;
    if (!h) { x.fillStyle = ink('band'); for (const [a, b] of F.meta.bands || []) x.fillRect(X(a), y0, X(b + 1) - X(a), y1 - y0); } // years the family chose to shade
    if (h) { x.fillStyle = ink('band'); x.fillRect(h.x, y0, h.e - h.x, y1 - y0); } // everyone whose line crosses this band was alive in this person's lifetime
    x.strokeStyle = ink('grid'); x.lineWidth = u; for (const y of years) { x.beginPath(); x.moveTo(X(y), y0); x.lineTo(X(y), y1); x.stroke(); }
    x.lineCap = 'round'; for (const b of bars) { const w = Math.min(6, Math.max(b.near ? Math.min(3.5, b.h / k * .5) : 1, b.h / u * .5)) * u; if (b.e + w < x0 || b.x - w > x1 || b.y + w < y0 || b.y - w > y1) continue; const lit = b === over || b === h; x.globalAlpha = lit ? 1 : on && h && (b.e < h.x || b.x > h.e) ? .16 : b.f & DIM ? .2 : b.f & MAYBE ? .5 : b.f & SIB ? .5 : b.f & LESS ? .75 : 1; x.strokeStyle = ink(lit ? 'ink' : b.c); x.lineWidth = lit ? Math.max(w, 3 * u) : w; x.setLineDash(b.f & MAYBE ? [4 * u, 5 * u] : []); x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.e, b.y); x.stroke(); }
    x.lineCap = 'butt'; x.setLineDash([]); x.globalAlpha = 1; if (h) { x.strokeStyle = ink('ink'); x.lineWidth = 1.25 * u; for (const [a, c] of kin(h)) { x.beginPath(); x.moveTo(c.x, a.y); x.lineTo(c.x, c.y); x.stroke(); } } };
  const nearest = ([x, y]) => { let best = null, least = Infinity; for (const s of bars) { const gap = Math.hypot(Math.max(0, s.x - x, x - s.e), s.y - y) / view.u - 2; if (gap < least) { least = gap; best = s; } } return best && { gap: least, dataset: { p: best.id }, s: best }; };
  const st = stage(svg, { nearest, onPick: el => open(el.dataset.p), onHover: el => { const id = el?.dataset.p || null; if (id === hot) return; hot = id; over = of.get(id) || null; paint(); label(); }, onDraw: v => { view = v;
    const px = 1000 / (hi - lo) / v.u, every = [10, 20, 50, 100, 200, 250, 500].find(s => s * px > 60 * REM) || 500; let a = ''; years = [];
    for (let y = Math.ceil(lo / every) * every; y <= hi; y += every) { const x = (X(y) - v.x0) / v.u; if (x < 0 || x > v.w) continue; years.push(y); const m = 21 * REM; if (x > m - 14 * REM && x < v.w - m + 14 * REM) a += '<span style="left:' + Math.max(m, Math.min(v.w - m, x)).toFixed(1) + 'px">' + y + '</span>'; }
    paint(v.zoomed ? 'zoom' : 'slide'); label(); if (a !== scale) { scale = a; axis.innerHTML = a; } } });
  st.fit([0, 0, 1000, H], pad);
  // With the keyboard, the arrows go down the lines in the order they are drawn.
  svg.onkeydown = e => { const k = e.key, at = bars.indexOf(over || of.get(on || ROOT.id)); if (k === 'Enter' && over) return open(over.id); if (k !== 'ArrowUp' && k !== 'ArrowDown') return;
    e.preventDefault(); const b = bars[over || on ? Math.min(bars.length - 1, Math.max(0, at + (k === 'ArrowDown' ? 1 : -1))) : Math.max(0, at)], p = b.p; over = b; hot = b.id; $('.sr', box).textContent = (p.short || p.name) + ', ' + shortYears(p.years) + '. ' + relates(p); paint(); label(); reveal(b); };
  // Slides over, without zooming, until the whole line and its name are clear of the open card.
  const reveal = b => { const { u, w, h, x0, y0 } = view, m = big ? [70, clearOf(450, 20), 130, 20] : [40, 14, Math.max(0, svg.getBoundingClientRect().bottom - innerHeight + $('#panel').offsetHeight) + 40, 8], name = Math.min(wide(b.p.short || b.p.name, true) * 15 * REM + 16, w - m[1] - m[3] - (b.e - b.x) / u);
    const shift = (a, z, from, to) => a < from || z - a > to - from ? a - from : z > to ? z - to : 0, dx = shift((b.x - x0) / u - name, (b.e - x0) / u, m[3], w - m[1]), dy = shift((b.y - y0) / u, (b.y - y0) / u, m[0], h - m[2]);
    if (dx || dy) st.slide(dx, dy); };
  return { ...st, sheets: [page], zoom: f => { const c = [view.x0 + view.w * view.u / 2, view.y0 + view.h * view.u / 2], b = of.get(on) || nearest(c)?.s; st.zoom(f, b ? [Math.max(b.x, Math.min(b.e, c[0])), b.y] : c); }, focus: id => { if (on === id && id) return on; hot = over = null; on = of.has(id) ? id : null; paint(); label(); if (on) reveal(of.get(on)); else if (!id) st.back(); return on; } };
}

const FIRST = Math.floor(Math.min(NOW - 20, ...F.people.filter(p => role(p) && (role(p) !== 'possible' || inTree(p))).map(bornAbout)) / 10) * 10;

const CHARTS = { family, time }; // branch.js adds tree and fan, and journeys.js adds the map
