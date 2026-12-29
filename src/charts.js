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
const shade = p => p === ROOT || p === READER ? 'ink' : tone(p.line);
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
function timeModel(b0) {
  const L = layout(true, shown), rows = [], first = new Map(), rowOf = new Map();
  // Someone reached through several lines is drawn once, at the nearest place.
  for (const q = [L.top]; q.length;) { const t = q.shift(); if (!t || first.has(t.p.id)) continue; first.set(t.p.id, t); q.push(...t.up); }
  const once = l => l.filter(s => !first.has(s.id) && first.set(s.id, null));
  // Close family brings a husband or wife and children along: brothers and sisters, aunts and uncles, and the person in the middle.
  const along = (s, g) => (g > 2 ? [] : [...wedTo(s), ...under(s).flatMap(c => [c, ...along(c, g)])]).filter(shown);
  const put = (s, t) => rows.push({ p: s, g: t.g + (t.g < 3 ? 1 : 2), maybe: t.maybe, sib: 1 });
  const heads = []; // a gap and a name above each side of the family
  (function walk(t) { if (!t || first.get(t.p.id) !== t) return; if (LINES[t.p.line] && (t.g === 3 || t.g === 2 && !t.up.length)) heads.push([rows.length, t.p.line]); const [f, m] = [t.up.find(x => x.n % 2 === 0), t.up.find(x => x.n % 2)], sibs = once(t.sibs.flatMap(s => [s, ...along(s, t.g)])), own = t.g === 1 ? once(along(t.p, 1)) : [], half = Math.ceil(sibs.length / 2);
    walk(f); if (t.g === 1) heads.push([rows.length, null]); sibs.slice(0, half).forEach(s => put(s, t)); rows.push({ p: t.p, g: t.g, maybe: t.maybe, t }); own.forEach(s => put(s, t)); sibs.slice(half).forEach(s => put(s, t)); walk(m); })(L.top);
  rows.forEach((r, i) => rowOf.set(r.p.id, i));
  const dated = rows.filter(r => LIFE.get(r.p.id)), lo = Math.floor(Math.min(...dated.map(r => LIFE.get(r.p.id).a)) / 50) * 50, hi = NOW + 4, wide = innerWidth > 900;
  const H = Math.max(520, b0.height - (innerWidth > 900 ? 144 : 110)), X = y => (y - lo) * (1000 / (hi - lo)), k = 1000 / Math.max(300, b0.width - (wide ? 300 : 40)), gap = 34 * REM * 1000 / Math.max(180, b0.width - (wide ? 255 : 186)), step = Math.max(H * k - gap * heads.length, H * k * .4) / rows.length, Y = i => i * step + heads.filter(h => h[0] <= i).reduce((s, h) => s + (h[1] ? gap : gap / 3), 0), thick = Math.min(7, Math.max(1.2, step * .55));
  const bars = [], ties = [], items = [];
  rows.forEach((r, i) => { const l = LIFE.get(r.p.id); if (!l) return; const x = X(l.a), e = Math.max(X(l.b), x + 3);
    bars.push({ id: r.p.id, x, e, y: Y(i), f: flags(r.p, r.maybe) + (r.sib ? SIB : 0), c: shade(r.p), w: +(r.g < 4 ? Math.max(thick, 4) : thick).toFixed(2) });
    items.push({ p: r.p, g: r.g, x: e, y: Y(i), r: 3, text: r.p.short || r.p.name, sub: null });
    for (const q of r.t?.up || []) if (LIFE.get(q.p.id)) ties.push({ x: n1(x), a: n1(Y(i)), b: n1(Y(rowOf.get(q.p.id))), c: shade(q.p) }); });
  items.sort((a, b) => a.g - b.g); return { bars, ties, items, sides: heads.map(([i, l], j) => l && { side: tone(l), text: sideOf(l), pin: true, at: [[0, Y(i) - Math.max(step / 2, 3 * k) - gap * .42]] }).filter(Boolean), hidden: rows.length - dated.length, lo, hi, H, k, thick, wide, X, met: new Set(bars.map(b => b.id)) };
}
const timeFor = b => kept('time' + Math.round(b.width) + 'x' + Math.round(b.height), () => timeModel(b));
function time(box, open) {
  const b0 = box.getBoundingClientRect(), { bars, ties, items, sides, hidden, lo, hi, H, k, thick, wide, X, met } = timeFor(b0);
  box.innerHTML = '<canvas class="sheet"></canvas><svg class="art" tabindex="0" role="application" aria-label="Lifelines. One line for each life, from birth to death. Use the up and down arrow keys to move between people and Enter to open one."><g class="lbs"></g></svg><p class="sr" aria-live="polite"></p><div class="axis" aria-hidden="true"></div>' + (hidden ? '<p class="aside">' + hidden + (hidden === 1 ? ' person' : ' people') + ' without dates ' + (hidden === 1 ? 'is' : 'are') + ' not shown.</p>' : '');
  const svg = $('svg', box), axis = $('.axis', box), lbs = $('.lbs', box), page = layer($('canvas', box), 'time0'); let hot = null, over = null, on = null, view, said = '', scale = '', years = [];
  const label = () => { if (!view) return; const h = items.find(i => i.p.id === (hot || on)), o = on && items.find(i => i.p.id === on), t = names(h ? [{ ...h, g: h === o ? 1 : h.g, force: true, sub: shortYears(h.p.years) }, ...(o && o !== h ? [o] : []), ...items.filter(i => i !== h && i !== o)] : items, view, { words: sides, side: 'end', always: items.length < 80 ? 99 : 3, edge: view.w - (wide && on ? 440 : 4) }); if (t !== said) { said = t; lbs.innerHTML = t; } };
  const paint = moved => { const l = years; if (view) page.paint(view, moved, (x, part) => draw(x, part, l)); };
  const draw = (x, { v: { u }, x0, y0, x1, y1 }, years) => { x0 -= 2 * u; y0 -= 2 * u; x1 += 2 * u; y1 += 2 * u;
    x.fillStyle = ink('band'); for (const [a, b] of F.meta.bands || []) x.fillRect(X(a), y0, X(b) - X(a), y1 - y0);
    x.strokeStyle = ink('grid'); x.lineWidth = u; for (const y of years) { x.beginPath(); x.moveTo(X(y), y0); x.lineTo(X(y), y1); x.stroke(); }
    x.globalAlpha = .28; for (const t of ties) { if (t.x < x0 - u || t.x > x1 + u) continue; x.strokeStyle = ink(t.c); x.beginPath(); x.moveTo(t.x, t.a); x.lineTo(t.x, t.b); x.stroke(); }
    x.lineCap = 'round'; for (const b of bars) { if (b.e + b.w < x0 || b.x - b.w > x1 || b.y + b.w < y0 || b.y - b.w > y1) continue; const lit = b === over || b.id === on; x.globalAlpha = lit ? 1 : b.f & MAYBE ? .5 : b.f & SIB ? .42 : b.f & LESS ? .72 : 1; x.strokeStyle = lit ? ink('ink') : ink(b.c); x.lineWidth = b.w; x.setLineDash(b.f & MAYBE ? [4, 5] : []); const y = +b.y.toFixed(1); x.beginPath(); x.moveTo(+b.x.toFixed(1), y); x.lineTo(+b.e.toFixed(1), y); x.stroke(); }
    x.lineCap = 'butt'; x.setLineDash([]); };
  const nearest = ([x, y]) => { let best = null, least = Infinity; for (const s of bars) { const gap = Math.hypot(Math.max(0, s.x - x, x - s.e), s.y - y) / view.u - thick / 2; if (gap < least) { least = gap; best = s; } } return best && { gap: least, dataset: { p: best.id }, s: best }; };
  const st = stage(svg, { nearest, onPick: el => open(el.dataset.p), onHover: el => { const id = el?.dataset.p || null, s = el?.gap <= 0 ? el.s : null; if (s !== over) { over = s; paint(); } if (id !== hot) { hot = id; label(); } }, onDraw: v => { view = v;
    const px = 1000 / (hi - lo) / v.u, every = [10, 20, 50, 100, 200, 250, 500].find(s => s * px > 46) || 500; let a = ''; years = [];
    for (let y = Math.ceil(lo / every) * every; y <= hi; y += every) { const x = (X(y) - v.x0) / v.u; if (x < 0 || x > v.w) continue; years.push(y); a += '<span style="left:' + x.toFixed(1) + 'px">' + y + '</span>'; }
    paint(v.zoomed ? 'zoom' : 'slide'); label(); if (a !== scale) { scale = a; axis.innerHTML = a; } } });
  st.fit([0, 0, 1000, H * k], wide ? [52, 215, 92 + (REM - 1) * 74, 40] : [20, 172, 100 + (REM - 1) * 30, 14]);
  // With the keyboard, the arrows go down the lines in the order they are drawn.
  svg.onkeydown = e => { const k = e.key, at = bars.indexOf(over) < 0 ? bars.findIndex(b => b.id === (on || ROOT.id)) : bars.indexOf(over); if (k === 'Enter' && over) return open(over.id); if (k !== 'ArrowUp' && k !== 'ArrowDown') return;
    e.preventDefault(); const b = bars[over || on ? Math.min(bars.length - 1, Math.max(0, at + (k === 'ArrowDown' ? 1 : -1))) : Math.max(0, at)], p = P.get(b.id); over = b; hot = b.id; $('.sr', box).textContent = (p.short || p.name) + ', ' + shortYears(p.years) + '. ' + relates(p); paint(); label(); reveal(b); };
  // Slides over, without zooming, until the whole line and its name are clear of the open card.
  const reveal = b => { const { u, w, h, x0, y0 } = view, m = wide ? [70, 450, 130, 40] : [28, 14, Math.max(0, svg.getBoundingClientRect().bottom - innerHeight + $('#panel').offsetHeight) + 40, 14], name = wide ? 200 : 150;
    const shift = (a, z, from, to) => a < from || z - a > to - from ? a - from : z > to ? z - to : 0, dx = shift((b.x - x0) / u, (b.e - x0) / u + name, m[3], w - m[1]), dy = shift((b.y - y0) / u, (b.y - y0) / u, m[0], h - m[2]);
    if (dx || dy) st.slide(dx, dy); };
  return { ...st, sheets: [page], zoom: f => st.zoom(f), focus: id => { if (on === id) return; hot = null; on = met.has(id) ? id : null; paint(); label(); if (on) reveal(bars.find(b => b.id === on)); else if (!id) st.back(); } };
}

const FIRST = Math.floor(Math.min(NOW - 20, ...F.people.filter(p => role(p) && (role(p) !== 'possible' || inTree(p))).map(bornAbout)) / 10) * 10;

/* ---------- Places ---------- */
/* Three levels that follow the zoom: countries, then their counties, states or provinces, then towns with a dot for each person. A country with places in only one area goes straight to its towns.
   The list beside the map always matches what the map shows. The build works out the country and area of each place from its position. */
const MX = lon => lon * 10, MY = lat => -Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 1800 / Math.PI;
const PLACE = Object.entries(F.places).filter(([k]) => MAPPED(k)).map(([k, p]) => ({ k, c: p.country, r: p.region, x: MX(p.lon), y: MY(p.lat) })), AT = new Map(PLACE.map(p => [p.k, p]));
const HAS_COUNTIES = new Set(PLACE.map(p => p.c).filter(c => new Set(PLACE.filter(p => p.c === c && p.r).map(p => p.r)).size > 1));
const inUnit = (c, r) => PLACE.filter(p => (!c || p.c === c) && (!r || p.r === r));
let mapAt = { c: null, r: null }, LAND = null; // the land is made once, then used again
/* Makes the shapes of the land, a few at a time if there is a time limit. Gives back true when they are all made. */
const COAST = []; let coast = null;
function landShapes(left) {
  if (LAND) return true;
  const ring = r => { let x = 0, y = 0, d = ''; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; d += (i ? 'L' : 'M') + tidy(MX(x / 1000), 1000, 3) + ' ' + tidy(MY(y / 1000), 1000, 3); } return d + 'Z'; };
  // Layer "" is the countries. Each country with areas of its own has a layer named after it.
  const layers = ['', ...Object.keys(window.OUTLINES.areas)], known = new Set(PLACE.flatMap(p => [p.c, p.c + '|' + p.r]));
  coast ||= layers.flatMap(k => (k ? window.OUTLINES.areas[k] : window.OUTLINES.countries).map(([n, rs]) => [k, n, rs]));
  while (COAST.length < coast.length) { const [k, n, rs] = coast[COAST.length], id = k ? k + '|' + n : n, u = known.has(id) && id; COAST.push('<path class="land" data-n="' + esc(n) + '"' + (u ? ' data-u="' + esc(u) + '"' : '') + ' d="' + rs.map(ring).join('') + '"/>'); if (left && left.timeRemaining() < 4) return false; }
  const t = document.createElement('template'); t.innerHTML = '<svg>' + layers.map(k => '<g class="lay" data-c="' + esc(k) + '">' + COAST.filter((_, i) => coast[i][0] === k).join('') + '</g>').join('') + '</svg>'; LAND = [...t.content.firstChild.childNodes]; return true;
}
function places(box, open, openPlace) {
  const big = innerWidth > 900;
  const who = F.people.filter(p => shown(p) && PLACED.get(p.id).length), ids = new Set(who.map(p => p.id)), moves = MOVES.filter(m => ids.has(m.p.id));
  box.innerHTML = '<svg class="art sea" role="group" aria-label="Map of where the family was">' + '<g class="flows"></g><g class="pins"></g></svg><section class="ledger" aria-label="Places on the map"><nav class="crumbs" aria-label="Part of the map"></nav><p class="said"></p><div class="span1" aria-hidden="true"><span>' + FIRST + '</span><span>' + NOW + '</span></div><ol></ol></section>';
  landShapes(); $('svg', box).prepend(...LAND);
  const svg = $('svg', box), pins = $('.pins', box), flows = $('.flows', box), list = $('.ledger ol', box), shapes = $$('.land[data-u]', svg); let view, on = null, focus = { c: null, r: null }, held = false, listed = '';
  const weigh = new Map(PLACE.map(p => [p.k, who.filter(x => PLACED.get(x.id).includes(p.k)).length]));
  // A county is framed around the places that hold nearly everyone, so that one far-off town does not shrink the rest.
  const core = (c, r) => { const l = inUnit(c, r).filter(p => weigh.get(p.k)), all = l.reduce((s, p) => s + weigh.get(p.k), 0); if (!all) return inUnit(c, r); const [mx, my] = ['x', 'y'].map(q => l.reduce((s, p) => s + p[q] * weigh.get(p.k), 0) / all), far = p => Math.hypot(p.x - mx, p.y - my); let sum = 0; return l.sort((a, b) => far(a) - far(b)).filter(p => { const keep = sum < all * .97; sum += weigh.get(p.k); return keep; }); };
  const pad = big ? [60, 120, 110, 380] : [140 * REM, 46, 56, 34];
  const bounds = ({ c, r }) => { const l = !c || r || !HAS_COUNTIES.has(c) ? core(c, r) : inUnit(c, r), least = !c ? 240 : r ? 1.6 : HAS_COUNTIES.has(c) ? 26 : 6, xs = l.map(p => p.x), ys = l.map(p => p.y), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], gx = Math.max(0, least - (b[2] - b[0])) / 2, gy = Math.max(0, least - (b[3] - b[1])) / 2; return [b[0] - gx, b[1] - gy, b[2] + gx, b[3] + gy]; };
  const units = [...new Set(PLACE.map(p => p.c))].map(c => ({ c, r: null })).concat([...new Set(PLACE.filter(p => p.r && HAS_COUNTIES.has(p.c)).map(p => p.c + '|' + p.r))].map(z => ({ c: z.split('|')[0], r: z.split('|')[1] }))).map(z => ({ ...z, b: bounds(z) }));
  // Which country or county the reader is looking at, worked out from the middle of the view.
  const looking = () => { const { u, w, h, x0, y0 } = view, X = x0 + (pad[3] + (w - pad[1] - pad[3]) / 2) * u, Y = y0 + (pad[0] + (h - pad[0] - pad[2]) / 2) * u; let best = { c: null, r: null }, size = 1e9;
    for (const z of units) { const [a, b, c, d] = z.b, full = Math.max((c - a) / (w - pad[1] - pad[3]), (d - b) / (h - pad[0] - pad[2])), ex = (c - a) * .4, ey = (d - b) * .4; if (u > full * 2.5 || X < a - ex || X > c + ex || Y < b - ey || Y > d + ey) continue; if (full < size || z.r && !best.r) { size = full; best = { c: z.c, r: z.r }; } }
    return best; };
  // The name of the thing on the map that stands for a town at this level.
  const unit = k => { const p = AT.get(k); return p.c !== focus.c ? p.c : HAS_COUNTIES.has(p.c) && !focus.r ? p.c + '|' + p.r : '@' + k; };
  const called = z => z[0] === '@' ? town(z.slice(1)) : z.split('|').at(-1), keysOf = z => z[0] === '@' ? [z.slice(1)] : inUnit(...z.split('|')).map(p => p.k);
  const count = f => { const m = new Map(); for (const p of who) for (const z of new Set((S.year ? [whereIn(p, S.year)].filter(Boolean) : PLACED.get(p.id)).map(f))) { if (!m.has(z)) m.set(z, []); m.get(z).push(p); } return m; };
  const middle = z => { let l = keysOf(z).map(k => AT.get(k)); if (Math.max(...l.map(p => p.x)) - Math.min(...l.map(p => p.x)) > 150) { const top = l.reduce((a, b) => weigh.get(b.k) > weigh.get(a.k) ? b : a); l = l.filter(p => p.r === top.r); } const n = l.reduce((s, p) => s + weigh.get(p.k) + .01, 0); return ['x', 'y'].map(q => l.reduce((s, p) => s + p[q] * (weigh.get(p.k) + .01), 0) / n); };
  const MID = new Map(); const mid = z => { if (!MID.has(z)) MID.set(z, middle(z)); return MID.get(z); };

  const draw = () => { const { u, x0, y0, w, h } = view, at = count(unit), sets = [], dots = n => 4.6 * Math.sqrt(n) + 4, disc = n => big ? 13 + 1.9 * Math.sqrt(n) : 12 + 1.1 * Math.sqrt(n);
    for (const [z, l] of [...at].sort((a, b) => b[1].length - a[1].length)) { const [x, y] = mid(z), one = z[0] === '@', r = one ? dots(l.length) : disc(l.length);
      // Towns closer together than their dots are drawn as one, and come apart as you zoom in.
      const near = one && sets.find(s => s.one && Math.hypot(s.x - x, s.y - y) / u < (s.r + r) * .8); if (near) { near.who = [...new Set([...near.who, ...l])]; near.zs.push(z); near.r = dots(near.who.length); } else sets.push({ x, y, r, one, zs: [z], who: [...l] }); }
    for (let k = 0; k < 30; k++) for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) { const a = sets[i], b = sets[j], dx = b.x - a.x || u, dy = b.y - a.y, d = Math.hypot(dx, dy), lap = (a.r + b.r + 3) * u - d; if (lap > 0) { const wa = b.who.length / (a.who.length + b.who.length); a.x -= dx / d * lap * wa; a.y -= dy / d * lap * wa; b.x += dx / d * lap * (1 - wa); b.y += dy / d * lap * (1 - wa); } }
    const seen = new Map(sets.flatMap(s => s.zs.map(z => [z, s])));
    // Journeys: thin where people set out, thicker where they arrived. In a given year, only the last ten years show.
    const flow = new Map(); for (const m of moves) { if (S.year && (m.y > S.year || m.y <= S.year - 10)) continue; const a = seen.get(unit(m.a)) || mid(unit(m.a)), b = seen.get(unit(m.b)) || mid(unit(m.b)); if (a === b || unit(m.a) === unit(m.b)) continue; const k = unit(m.a) + '>' + unit(m.b); if (!flow.has(k)) flow.set(k, { a, b, l: [] }); flow.get(k).l.push(m.p); }
    const spotOf = q => Array.isArray(q) ? q : [q.x, q.y];
    flows.innerHTML = [...flow.values()].map(({ a, b, l }) => { const [ax, ay] = spotOf(a), [bx, by] = spotOf(b), d = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / d, ny = (bx - ax) / d, up = nx * .16 * d * (ny > 0 ? -1 : 1), vp = ny * .16 * d * (ny > 0 ? -1 : 1), cx = (ax + bx) / 2 + up, cy = (ay + by) / 2 + vp, W = Math.min(9, 1.4 + Math.sqrt(l.length) * 1.3) * u / 2, e = d => d.toFixed(4), ex = bx - cx, ey = by - cy, el = Math.hypot(ex, ey) || 1, px = -ey / el * W, py = ex / el * W;
      return '<path class="flow" style="--c:' + color(l[0]) + '" d="M' + e(ax + px * .2) + ' ' + e(ay + py * .2) + 'Q' + e(cx + px * .5) + ' ' + e(cy + py * .5) + ' ' + e(bx + px) + ' ' + e(by + py) + 'L' + e(bx - px) + ' ' + e(by - py) + 'Q' + e(cx - px * .5) + ' ' + e(cy - py * .5) + ' ' + e(ax - px * .2) + ' ' + e(ay - py * .2) + 'Z"/>'; }).join('');
    const L = x0 + 3 * u, T = y0 + 3 * u, E = x0 + (w - 3) * u, B = y0 + (h - 3) * u; // the part of the map that shows, where a name must fit whole
    const used = sets.map(s => [s.x - s.r * u, s.y - s.r * u, s.x + s.r * u, s.y + s.r * u]); let text = '';
    pins.innerHTML = sets.map((s, si) => { const r = s.r * u, more = s.zs.length - 1, name = more > 1 ? 'Around ' + called(s.zs[0]) : more ? called(s.zs[0]) + ' and ' + called(s.zs[1]) : called(s.zs[0]), W = (wide(name, true) * 14 * REM + 5) * u, H = 17 * u, n = s.who.length;
      s.who.sort((a, b) => (a.line || '').localeCompare(b.line || '') || bornAbout(a) - bornAbout(b)); let inside = '';
      if (s.one) inside = s.who.map((p, i) => { const q = 4.6 * Math.sqrt(i + .35) * u, t = i * 2.39996; return '<circle class="pd' + cls(p) + '" cx="' + (s.x + q * Math.cos(t)).toFixed(4) + '" cy="' + (s.y + q * Math.sin(t)).toFixed(4) + '" r="' + (3.3 * u).toFixed(5) + '" style="--c:' + color(p) + '"/>'; }).join('');
      else { const by = new Map(); for (const p of s.who) by.set(color(p), (by.get(color(p)) || 0) + 1); let from = 0; const rr = r - 3 * u;
        for (const [c, k] of by) { const part = k / n * 100; inside += '<circle class="arc2" cx="' + s.x + '" cy="' + s.y + '" r="' + rr + '" pathLength="100" stroke-width="' + 5 * u + '" stroke-dasharray="' + (by.size > 1 ? Math.max(.5, part - 1.2) + ' 100' : '100 0') + '" stroke-dashoffset="' + -from + '" style="--c:' + c + '" transform="rotate(-90 ' + s.x + ' ' + s.y + ')"/>'; from += part; }
        inside += '<text class="num" x="' + s.x + '" y="' + (s.y + 4.8 * u) + '" font-size="' + 14 * u + '">' + n + '</text>'; }
      const put = [[s.x + r + 4 * u, s.y, 'start'], [s.x - r - 4 * u, s.y, 'end'], [s.x, s.y + r + 11 * u, 'middle'], [s.x, s.y - r - 8 * u, 'middle'], ...[s.y + r + 11 * u, s.y - r - 8 * u].map(y => [Math.max(L + W / 2, Math.min(E - W / 2, s.x)), y, 'middle'])].map(([x, y, a]) => { const l = a === 'start' ? x : a === 'end' ? x - W : x - W / 2; return { x, y, a, b: [l, y - H / 2, l + W, y + H / 2] }; }).find(t => t.b[0] >= L && t.b[2] <= E && t.b[1] >= T && t.b[3] <= B && !used.some((o, oi) => oi !== si && t.b[0] < o[2] && t.b[2] > o[0] && t.b[1] < o[3] && t.b[3] > o[1]));
      if (put && s.x > x0 && s.x < x0 + w * u && s.y > y0 && s.y < y0 + h * u) { used.push(put.b); text += '<text class="tn" x="' + put.x + '" y="' + (put.y + 4.6 * u) + '" text-anchor="' + put.a + '" font-size="' + 14 * REM * u + '">' + esc(name) + '</text>'; }
      return '<g class="town' + (on && s.zs.includes(on) ? ' on' : '') + '" data-z="' + esc(s.zs.join('^')) + '" tabindex="0" role="button" aria-label="' + esc(called(s.zs[0]) + (more ? ' and ' + more + ' more' : '') + ', ' + count1(n, 'person', 'people')) + '"><circle class="halo" cx="' + s.x + '" cy="' + s.y + '" r="' + r + '"/>' + inside + '</g>'; }).join('') + text;
    // Land is tinted by how many people were there.
    const c = count(k => AT.get(k).c), r = count(k => AT.get(k).c + '|' + AT.get(k).r), top = m => Math.max(1, ...[...m.values()].map(l => l.length)), tc = top(c), tr = top(r);
    for (const el of shapes) { const z = el.dataset.u, n = (z.includes('|') ? r : c).get(z)?.length || 0; el.style.setProperty('--t', n ? (.14 + .5 * Math.sqrt(n / (z.includes('|') ? tr : tc))).toFixed(2) : 0); }
    const inner = LAND.some(g => g.dataset.c && g.dataset.c === focus.c); for (const g of LAND) g.style.display = !g.dataset.c || g.dataset.c === focus.c ? 'inline' : 'none'; for (const el of LAND[0].children) el.style.display = inner && el.dataset.n === focus.c ? 'none' : ''; };

  /* The list beside the map. */
  const strip = v => { const m = Math.max(1, ...v); return '<svg class="strip" viewBox="0 0 ' + v.length + ' 10" preserveAspectRatio="none" aria-hidden="true">' + v.map((n, i) => n ? '<rect x="' + i + '" width="1.05" height="10" fill-opacity="' + (.18 + .82 * Math.sqrt(n / m)).toFixed(2) + '"/>' : '').join('') + '</svg>'; };
  const N = 66, bin = y => Math.max(0, Math.min(N - 1, Math.floor((y - FIRST) / (NOW - FIRST) * N))), PAST = who.flatMap(p => { const l = STEPS.get(p.id); return l.map((s, i) => [s.k, bin(s.y), bin(l[i + 1]?.y ?? LIFE.get(p.id).b)]); });
  const rowOf = k => { const p = AT.get(k); return !focus.c ? p.c : p.c !== focus.c ? null : HAS_COUNTIES.has(p.c) && !focus.r ? p.c + '|' + p.r : focus.r && p.r !== focus.r ? null : '@' + k; };
  const ledger = () => { const now = count(k => rowOf(k)), inside = k => rowOf(k) !== null, key = focus.c + '|' + focus.r;
    if (listed !== key) { listed = key; const y0 = S.year; S.year = null; const all = count(k => rowOf(k)); S.year = y0; const past = new Map(); PAST.forEach(([k, a, b]) => { const z = rowOf(k); if (!z) return; if (!past.has(z)) past.set(z, Array(N).fill(0)); for (let i = a; i <= b; i++) past.get(z)[i]++; });
      const steps = [['World', null, null], ...(focus.c ? [[focus.c, focus.c, null]] : []), ...(focus.r ? [[focus.r, focus.c, focus.r]] : [])];
      $('.crumbs', box).innerHTML = steps.map(([t, c, r], i) => i === steps.length - 1 ? '<b aria-current="true">' + esc(t) + '</b>' : '<button data-c="' + esc(c || '') + '">' + esc(t) + '</button><span aria-hidden="true">›</span>').join('');
      $$('.crumbs button', box).forEach(b => b.onclick = () => go({ c: b.dataset.c || null, r: null }));
      list.innerHTML = [...all].filter(([z]) => z).sort((a, b) => b[1].length - a[1].length || called(a[0]).localeCompare(called(b[0]))).map(([z, l]) => '<li><button data-z="' + esc(z) + '"><span class="who1">' + esc(called(z)) + '</span><span class="num1">' + l.length + '</span>' + strip(past.get(z) || []) + '</button></li>').join(''); list.scrollTop = 0; list.scrollLeft = 0;
      $$('button', list).forEach(b => { b.onclick = () => pickOne(b.dataset.z); b.onpointerenter = () => { on = b.dataset.z; draw(); }; b.onpointerleave = () => { if (panel.hidden) on = null; draw(); }; }); }
    const total = new Set([...now].filter(([z]) => z).flatMap(([, l]) => l)).size, where = focus.r || focus.c, words = !focus.c ? ['country', 'countries'] : HAS_COUNTIES.has(focus.c) && !focus.r ? F.areaWords?.[focus.c] || ['area', 'areas'] : ['place', 'places'], n = list.children.length;
    $('.said', box).innerHTML = S.year ? 'Last known places in ' + S.year + ': <b>' + count1(total, 'person', 'people') + '</b>' + (where ? ' here' : '') + '.' : '<b>' + count1(total, 'person', 'people') + '</b> in ' + n + ' ' + words[n === 1 ? 0 : 1] + '.' + (where ? ' <button class="see">See who</button>' : '');
    if ($('.see', box)) $('.see', box).onclick = () => openPlace(inUnit(focus.c, focus.r).map(p => p.k), where);
    box.classList.toggle('dated', !!S.year); box.style.setProperty('--when', S.year ? ((S.year - FIRST) / (NOW - FIRST)).toFixed(4) : 0);
    $$('button', list).forEach(b => { const k = now.get(b.dataset.z)?.length || 0; $('.num1', b).textContent = k; b.classList.toggle('none', !k); }); };

  const go = z => { focus = { c: z.c, r: z.r }; mapAt = focus; on = null; held = true; ledger(); st.fly(bounds(focus), pad, () => { held = false; draw(); }); };
  // Brings a town into the part of the map that the open panel leaves clear.
  const aside = k => { const { u, w, h } = view, p = AT.get(k), q = big ? [60, 470, 110, 380] : pad, a = Math.max(20, w - q[1] - q[3]) * u / 2, b = Math.max(20, h - q[0] - q[2]) * u / 2; held = true; st.fly([p.x - a, p.y - b, p.x + a, p.y + b], q, () => { held = false; draw(); }); };
  const pickOne = z => { if (z[0] === '@') { on = z; openPlace([z.slice(1)]); aside(z.slice(1)); } else { const [c, r] = z.split('|'); go({ c, r: r || null }); } };
  // A circle that stands for a country, a county or many towns zooms in. One that stands for a few towns opens them.
  const choose = el => { if (el.dataset.u) { const [c, r] = el.dataset.u.split('|'); if (c !== focus.c || (r || null) !== focus.r) go({ c, r: r || null }); return; }
    const zs = el.dataset.z.split('^'); if (zs.length === 1) return pickOne(zs[0]); const ks = zs.map(z => z.slice(1)), xs = ks.map(k => AT.get(k).x), ys = ks.map(k => AT.get(k).y), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    if (zs.length > 3 && Math.max(b[2] - b[0], b[3] - b[1]) > .5) { held = true; st.fly(b, pad.map(n => n + 50), () => { held = false; st.draw(); }); return; } on = zs[0]; openPlace(ks); aside(ks[0]); };
  const st = stage(svg, { pick: '[data-z],[data-u]', near: .0006, far: 1.05, onPick: choose, onDraw: v => { const again = !view || v.zoomed; view = v; if (!held) { const f = looking(); if (f.c !== focus.c || f.r !== focus.r) { focus = f; mapAt = f; ledger(); draw(); return; } } if (again) draw(); } });
  held = true; st.fit([MX(-170), MY(72), MX(178), MY(-50)]); // sets the zoom limits
  focus = mapAt; ledger(); if (!big) pad[0] = Math.max(pad[0], $('.ledger', box).offsetHeight + 16); // on a phone the list sits over the top of the map
  st.fit(bounds(focus), pad, false); held = false; ledger(); draw();
  svg.onkeydown = e => { const g = e.target.closest('.town'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choose(g); } };
  return { ...st, zoom: f => st.zoom(f, [view.x0 + (pad[3] + (view.w - pad[1] - pad[3]) / 2) * view.u, view.y0 + view.h * view.u / 2]), reset: () => go({ c: null, r: null }), goTo: (c, r) => go({ c: c || null, r: r || null }), focus: () => {}, clear: () => { on = null; draw(); }, year: () => { ledger(); draw(); }, showPlace: k => { const p = AT.get(k); focus = mapAt = { c: p.c, r: HAS_COUNTIES.has(p.c) && p.r || null }; held = true; ledger(); st.fit(bounds(focus), pad, false); on = '@' + k; aside(k); } };
}
const CHARTS = { family, time, places }; // branch.js adds tree and fan
