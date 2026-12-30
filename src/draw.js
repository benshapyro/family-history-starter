'use strict';
/* What the first picture needs: dragging and zooming, names, and the Family drawing. The build puts this file inside index.html, so the chart appears before the rest of the site has loaded. */
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* Rounds to so many tenths, hundredths or thousandths, exactly as toFixed() does but much faster. toFixed() settles the rare ties. */
const tidy = (v, k, d) => { const t = v * k, r = Math.round(t); return Math.abs(Math.abs(t - r) - .5) < 1e-6 ? +v.toFixed(d) : r / k; }, n1 = v => tidy(v, 10, 1);
/* The reader's own text size, so the charts grow with it. */
const REM = typeof getComputedStyle === 'function' ? Math.max(1, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1) : 1;
if (REM >= 1.25 && typeof document.documentElement?.classList === 'object') document.documentElement.classList.add('big'); // style.css gives the chart more of a phone's screen when words are large
/* The shared filters. */
const S = { all: true, maybe: false, group: null, year: null }; let MAYBE0 = false; // MAYBE0: whether possible ancestors show from the start, which the build decides

/* ---------- A drawing you can drag and zoom ---------- */
function stage(svg, { onDraw = () => {}, onPick = () => {}, onHover = () => {}, near = .03, far = 1.6, pick = '[data-p]', nearest = null, names = false }) { // "names" is for a drawing with hundreds of names in it
  let c = [0, 0], u = 1, home = null, queued = false, lastU = 0, flight = 0, box = null;
  // Asking for the size makes the browser lay the page out, so it is asked once and again only when it changes.
  const size = () => { if (!box) { const b = svg.getBoundingClientRect(); box = [b.width || 1, b.height || 1]; } return box; };
  new ResizeObserver(([e]) => { const b = e.contentRect; if (box && b.width && (Math.abs(b.width - box[0]) > .5 || Math.abs(b.height - box[1]) > .5)) { box = null; draw(); } }).observe(svg);
  let slow = false, frame = null, last = 0, rest = 0, base = null; // frame is where the drawing sits while it is stretched
  const place = () => frame || svg.getBoundingClientRect();
  const paint = exact => { queued = false; if (!svg.isConnected) return; const [w, h] = size(); svg.getBoundingClientRect(); // laying out before the view changes keeps the spacing of the letters on the map steady
    // Setting hundreds of names again at each step of a zoom is too slow for an older phone. There the browser stretches the drawing it has, and it is drawn sharp when the zoom stops or has gone far.
    const now = performance.now(), zooming = names && lastU && u !== lastU, x0 = c[0] - w * u / 2, y0 = c[1] - h * u / 2; if (zooming && !frame && now - last < 400 && now - last > 24) slow = true; last = now; clearTimeout(rest);
    if (zooming && slow && !exact && base.u / u < 2.2 && base.u / u > .45) { frame ||= svg.getBoundingClientRect(); svg.parentNode.style.overflow = 'hidden'; Object.assign(svg.style, { transformOrigin: '0 0', willChange: 'transform', overflow: 'visible', transform: 'translate(' + (base.x0 - x0) / u + 'px,' + (base.y0 - y0) / u + 'px) scale(' + base.u / u + ')' }); rest = setTimeout(paint, 200, true); }
    else { if (frame) { frame = null; svg.parentNode.style.overflow = ''; Object.assign(svg.style, { transformOrigin: '', willChange: '', overflow: '', transform: '' }); } base = { x0, y0, u }; svg.setAttribute('viewBox', [x0, y0, w * u, h * u].map(n => n.toFixed(3)).join(' ')); }
    onDraw({ u, w, h, x0: c[0] - w * u / 2, y0: c[1] - h * u / 2, zoomed: u !== lastU, close: (home?.u || u) / u }); lastU = u; };
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(() => paint()); } };
  const fit = ([x0, y0, x1, y1], pad = [30, 30, 30, 30], asHome = true, quiet = false) => { const [w, h] = size();
    u = Math.max((x1 - x0) / Math.max(60, w - pad[1] - pad[3]), (y1 - y0) / Math.max(60, h - pad[0] - pad[2]));
    c = [(x0 + x1) / 2 + (pad[1] - pad[3]) * u / 2, (y0 + y1) / 2 + (pad[2] - pad[0]) * u / 2]; if (asHome) home = { c: [...c], u }; lastU = 0; if (!quiet) paint(); };
  let landed = null; const land = () => { cancelAnimationFrame(flight); flight = 0; const f = landed; landed = null; f?.(); };
  // Glides to a new part of the drawing, unless the reader has asked for less movement.
  const fly = (b, pad, then = () => {}) => { cancelAnimationFrame(flight); landed = then; const from = [c, u]; fit(b, pad, false); const to = [c, u]; if (matchMedia('(prefers-reduced-motion:reduce)').matches || !from[1]) { land(); return; }
    const t0 = performance.now(), k = Math.log(to[1] / from[1]); [c, u] = from; paint();
    const step = t => { const q = Math.min(1, Math.max(0, t - t0) / 520), e = q < .5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2; u = from[1] * Math.exp(k * e); const m = Math.abs(k) < .01 ? e : (Math.exp(k * e) - 1) / (Math.exp(k) - 1); c = [0, 1].map(i => from[0][i] + (to[0][i] - from[0][i]) * m); paint(); if (q < 1) flight = requestAnimationFrame(step); else land(); }; flight = requestAnimationFrame(step); };
  // Slides the picture by so many dots of the screen, to bring someone clear of an open card. back() undoes that, unless the reader has moved the picture since.
  let stay = null; const still = () => stay && (flight || Math.hypot(c[0] - stay.c[0], c[1] - stay.c[1]) < u && Math.abs(u / stay.u - 1) < .001);
  const go = (c1, u1) => { const [w, h] = size(); fly([c1[0] - w * u1 / 2, c1[1] - h * u1 / 2, c1[0] + w * u1 / 2, c1[1] + h * u1 / 2], [0, 0, 0, 0]); };
  const slide = (dx, dy) => { const from = still() ? stay.from : { c: [...c], u }; stay = { from, c: [c[0] + dx * u, c[1] + dy * u], u }; go(stay.c, u); };
  const back = () => { const s = still() && stay.from; stay = null; if (s) go(s.c, s.u); };
  const at = (x, y) => { const b = place(); return [c[0] + (x - b.left - b.width / 2) * u, c[1] + (y - b.top - b.height / 2) * u]; };
  const zoom = (f, p = c) => { const n = Math.min(home.u * far, Math.max(home.u * near, u * f)); f = n / u; c = [p[0] - (p[0] - c[0]) * f, p[1] - (p[1] - c[1]) * f]; u = n; draw(); };
  // A dot counts if the pointer is on it or close by. A name counts too.
  const find = e => { const el = e.target.closest(pick); if (!nearest) return el; if (el?.tagName === 'text') return el; const n = nearest(at(e.clientX, e.clientY)); return n && n.gap <= 2 ? n : el || (n && n.gap <= 10 ? n : null); };
  const ptr = new Map(); let gap = 0, moved = 0, down = null, left = [0, 0];
  svg.onpointerdown = e => { land(); if (!ptr.size) { moved = 0; left = [0, 0]; down = find(e); } ptr.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; };
  svg.onpointermove = e => { const o = ptr.get(e.pointerId); if (!o) { if (e.pointerType === 'mouse') { const el = find(e); svg.style.cursor = el ? 'pointer' : ''; if (el?.tagName !== 'text') onHover(el); } return; }
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { const dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) { svg.setPointerCapture(e.pointerId); const q = devicePixelRatio || 1, go = [dx, dy].map((d, i) => { const s = Math.round((d + left[i]) * q) / q; left[i] += d - s; return s; }); c = [c[0] - go[0] * u, c[1] - go[1] * u]; draw(); } } // by whole dots of the screen, so the picture can be slid
    else { moved = 99; const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap && d) zoom(gap / d, at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); gap = d; } };
  svg.onpointerup = e => { ptr.delete(e.pointerId); gap = 0; if (down && moved <= 6) onPick(down); down = null; };
  svg.onpointercancel = e => { ptr.delete(e.pointerId); gap = 0; }; svg.onpointerleave = e => { ptr.delete(e.pointerId); onHover(null); };
  // A stretched drawing can be smaller than its box, so the wheel is listened for on the box around it.
  const outer = names ? svg.parentNode : svg, wheel = e => { if (!svg.isConnected) { outer.removeEventListener('wheel', wheel); return; } if (!svg.contains(e.target) && !(frame && e.target === outer)) return; e.preventDefault(); land(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? .012 : .003)), at(e.clientX, e.clientY)); }; outer.addEventListener('wheel', wheel, { passive: false });
  return { fit, fly, slide, back, zoom, draw, paint, reset: now => { c = [...home.c]; u = home.u; if (now === true) paint(); else if (now !== false) draw(); }, show: (x, y, f, now) => { c = [x, y]; if (f && u > home.u * f) u = home.u * f; if (now === true) paint(); else if (now !== false) draw(); }, get u() { return u; }, look: () => ({ c: [...c], u }), sit: (x, y, u1) => { c = [x, y]; u = u1; paint(); } };
}

/* Beside an open page the chart has its own room, so it doesn't leave a gap for the card that would float over it. */
const beside = () => typeof document !== 'undefined' && document.body?.classList.contains('beside'), clearOf = (card, none = 40) => beside() ? none : card;
/* On a wider screen the controls float over the bottom of the chart. These are their boxes, so that names can keep clear of them. */
let BUSY = [], busyKey = '';
function busy() {
  if (typeof innerWidth === 'undefined' || innerWidth <= 900) return [];
  const key = [innerWidth, innerHeight, document.documentElement.style.getPropertyValue('--beside'), document.body.className, document.body.dataset.view, $('.play')?.className, $('#opt')?.textContent, $('#zoom .fit')?.textContent].join('|'); if (key === busyKey) return BUSY;
  const o = $('#chart').getBoundingClientRect(); busyKey = key; return BUSY = $$('#zoom,#opt,.play,#views .shapes,.brief>.legend,.brief>b,.brief>.chip').map(e => e.getBoundingClientRect()).filter(b => b.width).map(b => [b.left - o.left - 6, b.top - o.top - 4, b.right - o.left + 6, b.bottom - o.top + 4]);
}
let PEN, FONT; const WIDE = new Map();
const wide = (s, bold) => { const k = bold + s; if (!WIDE.has(k)) { PEN ||= document.createElement('canvas').getContext('2d'); PEN.font = (bold ? '600' : '400') + ' 14px ' + (FONT ||= typeof getComputedStyle === 'function' && getComputedStyle(document.documentElement).getPropertyValue('--sans').trim() || 'sans-serif'); WIDE.set(k, PEN.measureText(s).width / 14); } return WIDE.get(k); };
/* Names are placed only where they fit, nearest generations first. More appear as you zoom in: those near the centre soon, and anyone else as soon as the dots around them are a line of text apart ("room"). */
function names(items, { u, w, h, x0, y0, close }, { max = 150, always = 3, each = .12, side = 'right', words = [], dots = [], edge = 0, k = 1, ends = null } = {}) {
  const used = dots.map(([x, y, r]) => [(x - x0) / u - r, (y - y0) / u - r, (x - x0) / u + r, (y - y0) / u + r]), marks = new Set(used), out = []; used.push(...busy()); let n = 0;
  // Letters are set at their real size, then scaled. A tiny font size would make the browser space them too widely.
  const put = (x, y) => 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') scale(' + u.toPrecision(5) + ')';
  const free = (b, over) => !used.some(o => !(over && marks.has(o)) && b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]), said = new Set();
  // The word for a relationship goes on its line where there is room. Otherwise it goes under the name.
  // The names of the people closest to the centre come before the name of a side.
  const near = items.filter(i => i.g < 3 && !(i.f & (SIB | WED | KID))).map(i => { const W = wide(i.text, true) * 15 * REM + 16, X = (i.x - x0) / u, Y = (i.y - y0) / u; return [X - (i.x > 1 ? 8 : W), Y - 20 * REM, X + (i.x < -1 ? 8 : W), Y + 34 * REM]; }), clear = b => !near.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  for (const t of words) { if (t.side) { const fs = 14 * REM, W = wide(t.text, true) * fs + fs * 2, H = fs * 1.75;
      const spots = t.at.map(([x, y]) => { const X = t.pin ? 8 + W / 2 : (x - x0) / u, Y = (y - y0) / u; return [X, Y, [X - W / 2, Y - H / 2, X + W / 2, Y + H / 2]]; }).filter(([, , b]) => b[0] > 3 && b[1] > 3 && b[2] < w - 3 && b[3] < h - 3 && (t.pin || clear(b))), over = b => used.reduce((n, o, i) => n + (b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1] ? i < dots.length ? 1 : 1e6 : 0), 0);
      // It may cover a distant dot or two when words are large, but never another name or a button.
      const at = spots.find(s => !over(s[2])) || spots.map(s => [over(s[2]), s]).sort((a, b) => a[0] - b[0]).find(s => s[0] < 1e6)?.[1]; if (!at) continue; used.push(at[2]); const [X, Y] = at, x = x0 + X * u, y = y0 + Y * u;
      out.push('<g class="wd side"><rect x="' + (x - W / 2 * u).toFixed(2) + '" y="' + (y - H / 2 * u).toFixed(2) + '" width="' + (W * u).toFixed(2) + '" height="' + (H * u).toFixed(2) + '" rx="' + (H / 2 * u).toFixed(2) + '"/><circle cx="' + (x - (W / 2 - fs * .85) * u).toFixed(2) + '" cy="' + y.toFixed(2) + '" r="' + (fs * .33 * u).toPrecision(4) + '" fill="' + ink(t.side) + '"/><text transform="' + put(x + fs * .45 * u, y + fs * .34 * u) + '" text-anchor="middle" font-size="' + fs + '">' + esc(t.text) + '</text></g>'); continue; }
    const X = (t.x - x0) / u, Y = (t.y - y0) / u, W = wide(t.text, true) * 14 * REM + 10, b = [X - W / 2, Y - 10, X + W / 2, Y + 10]; /* a word right beside someone else would seem to be about them */ if (t.len / u < W + 8 || !free(b) || dots.some(([x, y, , id]) => id && id !== t.id && id !== t.from && Math.abs((y - y0) / u - Y) < 14 && Math.max(b[0] - (x - x0) / u, (x - x0) / u - b[2]) < 32) || t.id?.startsWith?.('ring') && (b[0] < 0 || b[2] > w || b[1] < 0)) continue; used.push(b); said.add(t.id);
    out.push('<g class="wd' + (t.id?.startsWith?.('ring') ? ' ring1' : '') + '"><rect x="' + (t.x - W / 2 * u).toFixed(2) + '" y="' + (t.y - 9 * u).toFixed(2) + '" width="' + (W * u).toFixed(2) + '" height="' + (18 * u).toFixed(2) + '" rx="' + (9 * u).toFixed(2) + '"/><text transform="' + put(t.x, t.y + 4.4 * u) + '" text-anchor="middle" font-size="' + 14 * REM + '">' + esc(t.text) + '</text></g>'); }

  for (const it of items) { if (n >= max) break; if (!it.force && it.g > always && close < 1.7 + (it.g - always) * each && !(it.room / u > (it.f & (SIB | WED | KID) ? 24 : 17) && close > 1.3)) continue;
    if (it.word && !said.has(it.p.id)) it.sub = it.word[0].toUpperCase() + it.word.slice(1) + (it.sub ? ', ' + it.sub : ''); const X = (it.x - x0) / u, Y = (it.y - y0) / u; if (X < -40 || Y < -20 || X > w + 40 || Y > h + 20) continue;
    const span = ends && ends(it).map(x => (x - x0) / u), big = it.g < 3, fs = (it.force || big ? 15 : 14) * REM, text = esc(it.text), full = it.sub && (big || it.force), r = (it.r * k || 5) + 5; let hit, two;
    // Where a name and its years do not fit, the name alone may.
    for (two of full ? [true, false] : [false]) { const W = Math.max(wide(it.text, big) * fs, two ? wide(it.sub, false) * fs * .934 : 0) * 1.02, H = fs * (span ? .84 : 1.25), more = two ? fs * 1.15 : 0;
    const tries = side === 'start' ? [['end', span[0] - r, Y + fs * .35], ['start', span[1] + r, Y + fs * .35]] : side === 'below' ? [['middle', X, Y + r + fs * .8], ['middle', X, Y - r - fs * .3 - more], ['start', X + r, Y + fs * .35]] : [['start', X + r, Y + fs * .35], ['end', X - r, Y + fs * .35], ['middle', X, Y + r + fs * .8], ['middle', X, Y - r - fs * .3 - more]];
    if (!span && it.room / u < 34 && !it.force && it.g > always) tries.length = 2; // above or below its dot, a name in a crowd could belong to the next one
    if (it.low) tries.unshift(tries.splice(2, 1)[0]); else if (it.out) tries.unshift(tries.splice(1, 1)[0]); if (edge && !span && side !== 'end') tries.push(['end', X - r, Y - fs * .95], ['start', X + r, Y - fs * .95], ['end', X - r, Y + fs * 1.3], ['start', X + r, Y + fs * 1.3]);
    const at = tries.map(([a, x, y]) => { const l = a === 'start' ? x : a === 'end' ? x - W : x - W / 2; return { a, x, y, b: [l - 3, y - H * .85, l + W + 3, y + H * .3 + more] }; }), fits = over => at.find(t => free(t.b, over) && t.b[1] > -2 && (!edge || t.b[0] > 4 && t.b[2] < edge)); // a name cut in half by the top edge says nothing
    hit = fits() || (big && !two && fits(true)) || // the closest family are always named, over a small dot if need be
      (it.force && (side === 'start' ? at.find(t => t.b[0] > 4 && t.b[2] < edge) : { a: 'start', x: X + r, y: Y + fs * .35, b: [X + r - 3, Y - H, X + r + W, Y + H + more] })); if (hit) break; }
    if (!hit) continue; used.push(hit.b); n++;
    // A name set back from its line is joined to it.
    if (span) { const a = hit.a === 'end' ? hit.x + 3 : hit.x - 3, b = hit.a === 'end' ? X - 2 : (it.b.e - x0) / u + 2; if (Math.abs(a - b) > 8) out.push('<path class="lead2" d="M' + (x0 + a * u).toFixed(2) + ' ' + it.y.toFixed(2) + 'H' + (x0 + b * u).toFixed(2) + '"/>'); }
    out.push('<text class="nm' + (big ? ' big' : '') + '"' + (it.p ? ' data-p="' + it.p.id + '"' : '') + ' transform="' + put(x0 + hit.x * u, y0 + hit.y * u) + '" text-anchor="' + hit.a + '" font-size="' + fs + '">' + text + (two ? '<tspan class="yr" x="0" dy="1.2em">' + esc(it.sub) + '</tspan>' : '') + '</text>'); }
  return out.join('');
}


/* ---------- Drawing shapes ---------- */
/* The charts hold thousands of shapes. They are painted onto a canvas, because as separate page elements the browser has to restyle every one at each step of a zoom. */
const INK = {}, ink = k => INK[k] ||= getComputedStyle(document.documentElement).getPropertyValue('--' + k).trim();
const PALE = {}, pale = (k, part) => PALE[k + part] ||= 'rgb(' + [1, 3, 5].map(i => Math.round(parseInt(ink(k).slice(i, i + 2), 16) * part + parseInt(ink('paper').slice(i, i + 2), 16) * (1 - part))).join() + ')';
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/* A canvas that keeps the size of the chart. paint() hands the drawing function the part to draw, in the drawing's own units. "moved" says what changed since the last time: 'slide', 'zoom', or anything else for the picture itself.
   While it slides, the browser moves the picture already there, and only the strips that came into view are drawn.
   While zooming on a device too slow to draw every step, the last sharp picture is stretched, with an earlier and wider one behind it for the edges. It is drawn sharp again as soon as the zoom stops or has gone far. A fast device draws every step. */
const READYMADE = new Map(); // pictures of charts that nobody has opened yet, drawn while the page was quiet
function layer(el, kind) {
  let x = el.getContext('2d'), was = null, front = null, back = null, soft = false, inked = true, rest = 0, last = 0, full = false, slow = false, under = null;
  const plain = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; };
  const draw = (v, q, [a, b, c, d], how) => { const k = q / v.u; x.setTransform(k, 0, 0, k, -v.x0 * k, -v.y0 * k); x.globalAlpha = 1; x.setLineDash([]); how(x, { v, x0: v.x0 + a / k, y0: v.y0 + b / k, x1: v.x0 + c / k, y1: v.y0 + d / k }); };
  const strip = (v, q, r, how) => { if (r[2] <= r[0] || r[3] <= r[1]) return; x.save(); plain(); x.beginPath(); x.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); x.clip(); draw(v, q, r, how); x.restore(); };
  const hide = () => { for (const s of [front, back]) if (s) s.el.style.display = 'none'; soft = false; };
  // Sets the picture aside as it is, before the view changes, and carries on with another canvas.
  const keep = (W, H, q) => { const old = front; if (old && (!back || old.u > back.u)) { front = back; back = old; } const c = front?.el || document.createElement('canvas'), mine = el; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } c.className = el.className; c.style.cssText = '';
    if (!under) { under = document.createElement('div'); under.className = 'under'; el.before(under); } under.after(c); if (back) under.append(back.el); under.append(mine); front = { el: mine, q, u: was.u, x0: was.x0, y0: was.y0 }; el = c; x = c.getContext('2d'); };
  // Puts a kept picture where it belongs in this view, and says which part of the canvas it covers.
  const lay = (s, { u, x0, y0 }, q, W, H) => { const k = s.u / u, a = (s.x0 - x0) / u, b = (s.y0 - y0) / u, to = (v, n) => Math.min(n, Math.max(0, v)); s.el.style.cssText = 'transform-origin:0 0;will-change:transform;transform:translate(' + a + 'px,' + b + 'px) scale(' + k + ')'; const A = to(Math.ceil(a * q), W), B = to(Math.ceil(b * q), H); return [A, B, Math.max(A, to(Math.floor(a * q + W * k), W)), Math.max(B, to(Math.floor(b * q + H * k), H))]; };
  const paint = (v, moved, how, sure) => { const { u, w, h, x0, y0 } = v, q = devicePixelRatio || 1, W = Math.round(w * q), H = Math.round(h * q), same = el.width === W && el.height === H, now = performance.now(); clearTimeout(rest);
    if (full && now - last < 400) slow = now - last > 26; last = now; full = false;
    if (moved === 'slide' && same && (soft ? front.u === u && front.q === q : was && was.u === u && was.q === q)) {
      const from = soft ? front : was, ex = (from.x0 - x0) / u * q, ey = (from.y0 - y0) / u * q, sx = Math.round(ex), sy = Math.round(ey);
      // Only whole dots can be moved without blurring.
      if (Math.abs(ex - sx) < .02 && Math.abs(ey - sy) < .02 && Math.abs(sx) < W * .5 && Math.abs(sy) < H * .5) { if (!soft) { if (!sx && !sy) return; keep(W, H, q); soft = inked = true; was = null; }
        if (back) back.el.style.display = 'none'; front.el.style.cssText = 'will-change:transform;transform:translate(' + sx / q + 'px,' + sy / q + 'px)'; if (inked) { plain(); x.clearRect(0, 0, W, H); inked = false; }
        if (sx || sy) { inked = true; const t = Math.max(0, sy), b = H + Math.min(0, sy); strip(v, q, sx > 0 ? [0, t, sx, b] : [W + sx, t, W, b], how); strip(v, q, sy > 0 ? [0, 0, W, sy] : [0, b, W, H], how); }
        rest = setTimeout(() => el.isConnected && paint(v, 'zoom', how, true), 200); return; } }
    if (!same || moved !== 'zoom' && moved !== 'slide' && !sure) { hide(); if (front) front.u = 0; if (back) back.u = 0; } // the kept pictures no longer match
    if (slow && !sure && moved === 'zoom' && same && (soft || was)) {
      const k = (soft ? front.u : was.u) / u; if (k < 3 && k > .4) { if (!soft) { keep(W, H, q); inked = true; } soft = true; was = null;
        let [A, B, C, Z] = lay(front, v, q, W, H); if (back) { if (back.u > front.u && (A || B || C < W || Z < H)) { const r = lay(back, v, q, W, H); A = Math.min(A, r[0]); B = Math.min(B, r[1]); C = Math.max(C, r[2]); Z = Math.max(Z, r[3]); } else back.el.style.display = 'none'; }
        if (inked) { plain(); x.clearRect(0, 0, W, H); inked = false; }
        if (A || B || C < W || Z < H) { inked = true; for (const r of [[0, 0, W, B], [0, Z, W, H], [0, B, A, Z], [C, B, W, Z]]) strip(v, q, r, how); }
        rest = setTimeout(() => el.isConnected && paint(v, 'zoom', how, true), 200); return; } }
    // The first picture of a chart may have been drawn already, for exactly this view.
    const made = !was && !front && READYMADE.get(kind); if (made && made.key === madeKey() && made.el.width === W && made.el.height === H && Math.abs(made.u - u) < 1e-9 && Math.abs(made.x0 - x0) < 1e-6 && Math.abs(made.y0 - y0) < 1e-6) { el.width = W; el.height = H; x.drawImage(made.el, 0, 0); was = { u, q, x0, y0 }; return; }
    hide(); if (!same) { el.width = W; el.height = H; } else { plain(); x.clearRect(0, 0, W, H); }
    was = { u, q, x0, y0 }; full = !sure; draw(v, q, [0, 0, W, H], how); };
  // Draws again only around the given boxes, for when a few shapes changed and the view did not. Gives back false if that would not save anything.
  const patch = (v, boxes, how) => { const q = devicePixelRatio || 1, W = el.width, H = el.height, T = 48 * q, nx = Math.ceil(W / T), ny = Math.ceil(H / T), on = new Uint8Array(nx * ny), k = q / v.u; if (!was || soft || was.u !== v.u) return false; let n = 0;
    const span = (o, f) => { const a = Math.max(0, Math.floor((o.x0 - v.x0) * k / T)), b = Math.max(0, Math.floor((o.y0 - v.y0) * k / T)), c = Math.min(nx - 1, Math.floor((o.x1 - v.x0) * k / T)), d = Math.min(ny - 1, Math.floor((o.y1 - v.y0) * k / T)); for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) if (f(j * nx + i)) return true; return false; };
    for (const o of boxes) span(o, i => { if (!on[i]) { on[i] = 1; n++; } }); if (n > nx * ny * .6) return false; if (!n) return true;
    x.save(); plain(); x.beginPath(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (on[j * nx + i]) { let e = i; while (e + 1 < nx && on[j * nx + e + 1]) e++; x.rect(i * T, j * T, (e - i + 1) * T, T); i = e; } x.clip(); x.clearRect(0, 0, W, H);
    draw(v, q, [0, 0, W, H], (x, part) => how(x, part, o => span(o, i => on[i]))); x.restore(); return true; };
  return { paint, patch, get el() { return el; }, get at() { return was; } };
}
const madeKey = () => [S.all, S.maybe, S.group, innerWidth, innerHeight, beside() && document.documentElement.style.getPropertyValue('--beside'), devicePixelRatio].join();
/* The same quarter-second fade that the page's own styles use ("ease"). */
const ease = t => { let s = t; for (let i = 0; i < 5; i++) { const f = 3 * (1 - s) ** 2 * s * .25 + 3 * (1 - s) * s * s * .25 + s ** 3 - t, d = 3 * (1 - s) ** 2 * .25 + 3 * s * s * .75; s -= f / d; } return 3 * (1 - s) ** 2 * s * .1 + 3 * (1 - s) * s * s + s ** 3; };

/* ---------- Family ---------- */
const RING = ['Parents', 'Grandparents', 'Great-grandparents', '2× great-grandparents', '3× great-grandparents', '4× great-grandparents'];
/* What a shape is, as a sum: a brother or sister, a husband or wife, outside the chosen group, only possible, not yet confirmed, a second route to someone already drawn, or a child, niece or nephew below the centre. */
const SIB = 1, WED = 2, DIM = 4, MAYBE = 8, LESS = 16, ALSO = 32, KID = 64;
const FADE = { ln: f => f & ALSO ? .14 : f & DIM ? .1 : f & MAYBE ? .3 : .42, nd: f => f & DIM ? .16 : f & MAYBE ? .75 : f & SIB ? .85 : 1 };
/* Adds the box around each line, and the box around everyone, counting each person where they first appear. */
function ringBounds(M) {
  for (const l of M.lines) { const p = l.p; l.x0 = Math.min(p[0], p[2], p[4], p[6]); l.x1 = Math.max(p[0], p[2], p[4], p[6]); l.y0 = Math.min(p[1], p[3], p[5], p[7]); l.y1 = Math.max(p[1], p[3], p[5], p[7]); }
  if (!M.edge) { const met = new Set(), b = [Infinity, Infinity, -Infinity, -Infinity]; for (const d of M.dots) { if (met.has(d.id)) continue; met.add(d.id); b[0] = Math.min(b[0], d.x); b[1] = Math.min(b[1], d.y); b[2] = Math.max(b[2], d.x); b[3] = Math.max(b[3], d.y); } M.edge = b; }
  return M;
}
/* A phone has room for a first name and a surname. "Ann Mary Example of Hill" is Ann Example and "Ana Pia da Fontanova" is Ana da Fontanova. "Edith of Hill" and "Osric II of Hill" stay whole, and so does a name that is all one piece: one with the surname first, or in a script without capitals, where nothing shows which part is which.
   last: the surname, if the family file gives it. lastFirst: the build saw that the surname comes first. */
const TITLE = /^(Sir|Dame|Rev\.?|Lady|Lord|Dr\.?|Mrs?\.?|Miss|Ms\.?)$/, CROWN = /^(King|Queen|Emperor|Empress|Prince|Princess|Count|Countess|Duke|Duchess|Saint|St\.?)$/;
function phoneName(s, last, lastFirst) {
  const t = s.replace(/ \(.*\)|,.*/g, '').replace(/^The (?=\S+ \S+$)/, ''); if (lastFirst || !/\p{Lu}/u.test(t) || last && t.startsWith(last + ' ')) return t;
  const w = t.split(' '), n = TITLE.test(w[0]) ? 2 : 1; if (CROWN.test(w[0]) || /^[IVX]+$/.test(w[n])) return t;
  const of = w.indexOf('of'); if (of > 0) { if (of <= n) return t; w.length = of; } // "of" and a place, after a surname, can go
  let i = w.length - 1; if (last && w.join(' ').endsWith(' ' + last)) i = w.length - last.split(' ').length;
  else { if (i > n && /^(Jr|Sr|Junior|Senior|[IVX]+)\.?$/.test(w[i])) i--; while (i > n && /^(\p{Ll}.*|Van|Von|De|Den|Der|Da|Di|Du|Del|Della|La|Le|El|Al|Bin|Ibn|Ben|St\.?)$/u.test(w[i - 1])) i--; }
  return i <= n ? w.join(' ') : [...w.slice(0, n), ...w.slice(i)].join(' ');
}
/* Draws a model made by ringModel(). A dot is { id, x, y, r, f, c, born, g, text, sub, tight } and a line is { a, b, f, c, born }, from dot a out to dot b. */
function rings(box, M, open) {
  const R = M.R;
  box.innerHTML = '<svg class="sheet rings">' + R.slice(2, 8).map(r => '<circle class="ring" r="' + r + '"/>').join('') + '</svg><div class="sheet lns"><canvas class="sheet"></canvas></div><div class="sheet nds"><canvas class="sheet"></canvas></div><svg class="art" tabindex="0" role="application" aria-label="' + esc(M.label) + '"><g class="trace"></g><g class="lbs"></g></svg><p class="sr" aria-live="polite"></p>';
  const svg = $('.art', box), circles = $('.rings', box), lbs = $('.lbs', box), traced = $('.trace', box), under = $$('div.sheet', box), lns = layer(under[0].firstChild, 'family0'), nds = layer(under[1].firstChild, 'family1');
  let hot = null, over = null, on = null, cur = M.root, view, tr = null, POS, items, said = '', opened = 1; // opened: how much closer than "Show all" the chart starts
  const adopt = m => { M = m; POS = new Map(); for (const d of M.dots) if (!POS.has(d.id)) POS.set(d.id, [d.x, d.y]); const side = d => d.f & (SIB | WED | KID) ? 1 : 0; items = M.dots.filter(d => d.text).sort((a, b) => a.g - b.g || side(a) - side(b)); for (const d of items) { d.p = d; if (d.tight && innerWidth <= 900) d.text = d.tight; d.low = d.id === M.root || !!(d.f & KID); d.out = d.x < -1; } roomy(); };
  // How far each dot is from the next one. Brothers, sisters, husbands and wives are small dots that crowd an ancestor, so they do not count against the ancestor.
  const roomy = () => { const l = [...items].sort((a, b) => a.x - b.x), small = d => !!(d.f & (SIB | WED | KID)); l.forEach((d, i) => { let m = 200; for (const s of [-1, 1]) for (let j = i + s; l[j] && Math.abs(l[j].x - d.x) < m; j += s) if (l[j].id !== d.id && (small(d) || !small(l[j]))) m = Math.min(m, Math.hypot(l[j].x - d.x, l[j].y - d.y)); d.room = m; }); };
  adopt(M);
  // The page starts with only the dots in view. The rest are added when the reader moves, or when there is a quiet moment.
  const whole = () => { if (!M.part || typeof modelOf !== 'function') return false; adopt(modelOf()); return true; };
  const late = d => S.year && d.born > S.year, grow = () => Math.pow(1 / view.close, .45);

  // Dots and lines fade when a year hides or shows them, as they would with a style on each one.
  let fades = new Map(), wasYear = null, ticking = 0;
  const alpha = (o, full, t) => { const to = S.year && o.born > S.year && !(o.f & ALSO) ? (full === FADE.ln ? .05 : .08) : full(o.f), f = fades.get(o); if (!f) return to; const q = (t - f.t) / 250; return q >= 1 ? to : f.from + (to - f.from) * ease(Math.max(0, q)); };
  // Only dots have an id. (A dot with a name also has a "p", for names() to use.)
  const paint = moved => { if (!view) return; const { u } = view, edge = 2 * u, now = performance.now(), k = grow();
    const wide1 = o => !o.id ? { x0: o.x0 - edge, y0: o.y0 - edge, x1: o.x1 + edge, y1: o.y1 + edge } : (m => ({ x0: o.x - m, y0: o.y - m, x1: o.x + m, y1: o.y + m }))(o.r * k + edge);
    const lines = (x, { x0, y0, x1, y1 }, hit) => { let was = ''; x.lineWidth = 1.3 * u; x0 -= edge; y0 -= edge; x1 += edge; y1 += edge;
      for (const l of M.lines) { if (l.x1 < x0 || l.x0 > x1 || l.y1 < y0 || l.y0 > y1 || hit && !hit(wide1(l))) continue;
        const s = l.c + (l.f & MAYBE); if (s !== was) { was = s; x.strokeStyle = ink(l.c); x.setLineDash(l.f & MAYBE ? [4 * u, 4 * u] : []); }
        x.globalAlpha = alpha(l, FADE.ln, now); x.beginPath(); x.moveTo(l.p[0], l.p[1]); x.bezierCurveTo(l.p[2], l.p[3], l.p[4], l.p[5], l.p[6], l.p[7]); x.stroke(); } };
    const dots = (x, { x0, y0, x1, y1 }, hit) => { let was = null;
      for (const d of M.dots) { const lit = d === over || d.id === on, r = d.r * k, m = r + 2 * u; if (d.x + m < x0 || d.x - m > x1 || d.y + m < y0 || d.y - m > y1 || hit && !hit(wide1(d))) continue;
        const s = d.c + d.f + lit; if (s !== was) { was = s; x.fillStyle = d.f & (MAYBE | WED) ? ink('paper') : d.f & LESS ? pale(d.c, .58) : ink(d.c); x.strokeStyle = lit ? ink('ink') : d.f & (MAYBE | WED) ? ink(d.c) : ink('paper'); x.lineWidth = (lit ? 2.4 : d.f & WED ? 1.8 : 1.2) * u; x.setLineDash(d.f & MAYBE ? [2 * u, 2 * u] : []); }
        const a = lit && !(d.f & DIM) && !late(d) ? 1 : alpha(d, FADE.nd, now); x.globalAlpha = a; x.beginPath();
        // A see-through dot is filled only up to its outline, so the two do not show through each other.
        if (a < 1 && !(d.f & MAYBE)) { x.arc(d.cx, d.cy, Math.max(0, r - x.lineWidth / 2), 0, 7); x.fill(); x.beginPath(); x.arc(d.cx, d.cy, r, 0, 7); } else { x.arc(d.cx, d.cy, r, 0, 7); x.fill(); } x.stroke(); } };
    if (fades.size && moved !== 'fade') moved = ''; const some = moved === 'fade' && [...fades.keys()];
    for (const [page, how, l] of [[lns, lines, some && some.filter(o => !o.id)], [nds, dots, some && some.filter(o => o.id)]]) if (!some || !page.patch(view, l.map(wide1), how)) page.paint(view, moved, how);
    if (fades.size) { for (const [o, f] of fades) if (now - f.t >= 250) fades.delete(o); fading(); } };
  const fading = () => { if (fades.size && !ticking) ticking = requestAnimationFrame(() => { ticking = 0; if (svg.isConnected) paint('fade'); }); };
  const refade = () => { const now = performance.now(), y0 = wasYear, y1 = S.year; wasYear = y1; if (y0 === y1) return true; if (still()) return false;
    for (const [l, full] of [[M.lines, FADE.ln], [M.dots, FADE.nd]]) for (const o of l) { if (o.f & ALSO) continue; const a = !!y0 && o.born > y0, b = !!y1 && o.born > y1; if (a === b) continue; const low = full === FADE.ln ? .05 : .08, f = fades.get(o), before = a ? low : full(o.f), q = f ? (now - f.t) / 250 : 1; fades.set(o, { t: now, from: q < 1 ? f.from + (before - f.from) * ease(Math.max(0, q)) : before }); } fading(); return true; };

  const nearest = ([X, Y]) => { const k = grow(), u = view.u; let best = null, least = Infinity; for (const d of M.dots) { if (late(d)) continue; const gap = (Math.hypot(d.x - X, d.y - Y) - d.r * k) / u; if (gap < least) { least = gap; best = d; } } return best && { gap: least, dataset: { p: best.id }, d: best }; };
  const st = stage(svg, { nearest, onPick: el => open(el.dataset.p), onHover: el => { const id = el?.dataset.p || null, o = el?.gap <= .6 ? el.d : null; if (o !== over) { over = o; paint(); } if (id !== hot) { hot = id; label(); } },
    onDraw: v => { const more = view && whole(); view = v; circles.setAttribute('viewBox', svg.getAttribute('viewBox')); if (tr) traced.style.setProperty('--k', grow().toFixed(4)); paint(more ? '' : v.zoomed ? 'zoom' : 'slide'); label(); } });
  const write = html => { if (html !== said) { said = html; lbs.innerHTML = html; } };
  // Picks out a few people, joins them, and dims the rest. Steps are { a, b, word }, and the word says what b is to a.
  const trace = (first, steps, then = () => {}) => { const n1 = v => v.toFixed(1), on = steps.filter(s => POS.has(s.a.id) && POS.has(s.b.id)); if (!on.length) { untrace(); then(); return; } const bend = s => { const [ax, ay] = POS.get(s.a.id), [bx, by] = POS.get(s.b.id), d = Math.hypot(bx - ax, by - ay) || 1, k = d < 60 ? 0 : .08; return { ax, ay, bx, by, len: d, cx: (ax + bx) / 2 - (by - ay) * k, cy: (ay + by) / 2 + (bx - ax) * k }; };
    tr = { ids: [...new Set([first, ...on.map(s => s.b)])], steps: on.map(s => ({ ...s, ...bend(s) })), first, wordOf: new Map(on.map(s => [s.b.id, s.word])) };
    under.forEach(c => c.classList.add('faint')); traced.innerHTML = tr.steps.map(s => '<path class="tl' + (s.conf === 'Possible' ? ' maybe' : '') + '" d="M' + n1(s.ax) + ' ' + n1(s.ay) + 'Q' + n1(s.cx) + ' ' + n1(s.cy) + ' ' + n1(s.bx) + ' ' + n1(s.by) + '"/>').join('') + tr.ids.map(p => { const [x, y] = POS.get(p.id); return '<circle class="nd' + (p === first ? ' on' : '') + (p.link === 'Confirmed' ? '' : ' lessure') + '" data-p="' + p.id + '" cx="' + n1(x) + '" cy="' + n1(y) + '" style="--r:' + (p === first ? 9 : 7) + 'px;--c:' + color(p) + '"/>'; }).join('');
    const xs = tr.ids.map(p => POS.get(p.id)[0]), ys = tr.ids.map(p => POS.get(p.id)[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], gx = Math.max(0, 170 - (b[2] - b[0])) / 2, gy = Math.max(0, 130 - (b[3] - b[1])) / 2, big = innerWidth > 900;
    st.fly([b[0] - gx, b[1] - gy, b[2] + gx, b[3] + gy], big ? [beside() ? 110 : 70, clearOf(610, 150), beside() ? 100 : 70, 150] : [50, 110, Math.max(60, svg.getBoundingClientRect().bottom - innerHeight * .5 + 30), 60], () => { label(); then(); }); label(); };
  const untrace = () => { tr = null; under.forEach(c => c.classList.remove('faint')); traced.innerHTML = ''; label(); };
  function label() { if (!view) return; const k = grow() / view.u;
    if (tr) { write(names(tr.ids.map(p => { const [x, y] = POS.get(p.id); return { p, x, y, g: p === tr.first ? 1 : 2, r: 8 * k, text: innerWidth > 900 ? p.short || p.name : phoneName(p.short || p.name, p.surname, p.lastFirst), sub: shortYears(p.years), word: tr.wordOf.get(p.id) }; }), view, { words: tr.steps.map(s => ({ id: s.b.id, from: s.a.id, text: s.word, len: s.len, x: (s.ax + 2 * s.cx + s.bx) / 4, y: (s.ay + 2 * s.cy + s.by) / 4 })), dots: tr.ids.map(p => [...POS.get(p.id), 7 * k + 2, p.id]), edge: view.w - (innerWidth > 900 ? clearOf(430, 6) : 6) })); return; }
    const h = hot && items.find(i => i.id === hot), l = S.year || h ? items.filter(i => i !== h && !late(i)) : items, inside = d => d.x > view.x0 && d.y > view.y0 && d.x < view.x0 + view.w * view.u && d.y < view.y0 + view.h * view.u;
    write(names(h ? [{ ...h, force: true }, ...l] : l, view, { k, dots: view.close > 1.3 || M.named < 70 ? l.filter(inside).map(d => [d.x, d.y, d.r * k + 1]) : [], always: view.close < 1.4 ? (M.named < 70 ? 6 : M.named < 220 ? 5 : 3) : innerWidth > 900 ? 6 : 5, each: .5, edge: view.w - 4, words: (M.sides || []).map(([side, text, a]) => ({ side, text, at: [.5, .72, .3, -.4, 1.1, 1.5, 2, 2.6].map(d => R[3] + d * (R[4] - R[3])).flatMap(r => [0, .16, -.16, .32, -.32, .5, -.5].map(b => [r * Math.cos(a + b), r * Math.sin(a + b)])) })).concat((R[4] - R[3]) / view.u < 44 ? [] : R.slice(2, 8).map((r, i) => ({ id: 'ring' + i, text: RING[i], len: 1e9, x: 0, y: -r })).concat(M.below ? [{ id: 'ringkids', text: M.below, len: 1e9, x: 0, y: R[2] + 42 * view.u }] : [])) }));
    const b = $('#zoom .fit'), t = view.close < 1.12 && opened > 1.15 ? 'Close family' : 'Show all'; if (b && b.textContent !== t) b.textContent = t; }
  const wide = innerWidth > 900, near = M.deep > (wide ? 5 : 3) && !M.group;
  // Opens on the family that people knew.
  const start = now => { if (!near) return; const b = svg.getBoundingClientRect(); st.reset(false); const part = Math.min(1, (wide ? (R[5] + 34) * 2 / b.height : Math.min(1.3, (R[3] + 40) * 2 / b.width)) / st.u); opened = 1 / part; st.show(0, 0, part, now); };
  // A small family gets whole rings, so that it sits in the middle and leaves room for the controls.
  const ring = near || !wide || M.group ? 0 : R[Math.max(3, Math.min(M.deep, 5))] + 6;
  st.fit([Math.min(-R[2], M.edge[0]), Math.min(-R[2], -ring, M.edge[1]), Math.max(R[2], M.edge[2]), Math.max(ring && M.deep < 5 ? ring : -Infinity, M.edge[3])], wide ? [34, 60, ring && M.deep < 5 ? 70 : 40, 60] : [20, 14, 20, 14], true, near); start(true);
  svg.onkeydown = e => { whole(); const k = e.key, p = typeof P === 'undefined' ? null : P.get(cur); let to = null; if (!p) return; const s = spot(p);
    if (k === 'Enter') { open(cur); return; }
    if (k === 'ArrowUp') to = P.get(p.father || p.maybe?.father) || P.get(p.mother || p.maybe?.mother);
    if (k === 'ArrowDown') to = (KIDS.get(cur) || []).find(x => spot(x)) || (KIDS.get(cur) || []).find(x => POS.has(x.id)) || (s ? null : ANCHOR.get(cur));
    if (k === 'ArrowRight' || k === 'ArrowLeft') { const ring = items.filter(i => i.g === (items.find(z => z.id === cur)?.g)), i = ring.findIndex(z => z.id === cur); to = P.get(ring[(i + (k === 'ArrowRight' ? 1 : ring.length - 1)) % ring.length]?.id); }
    if (!to || !POS.has(to.id)) return; e.preventDefault(); cur = hot = to.id; $('.sr', box).textContent = to.name + ', ' + shortYears(to.years) + '. ' + relates(to); st.show(...POS.get(to.id), .6); };
  return { ...st, sheets: [lns, nds], zoom: f => st.zoom(f), reset: () => view.close < 1.12 && opened > 1.15 && near ? start() : st.reset(), whole: () => { if (M.part) { whole(); paint(); label(); } }, year: () => { const more = whole(); if (!refade() || more) paint(); label(); }, trace: (p, steps, then) => { whole(); hot = null; cur = p.id; trace(p, steps, then); return POS.has(p.id) ? p.id : null; }, focus: id => { whole(); untrace(); if (POS.has(id)) { hot = on = cur = id; } else { hot = on = null; } paint(); label(); } };
}

/* ---------- The first picture ---------- */
/* The build works out where everyone goes and puts the part that shows first in the page, packed as plain numbers. */
function unpack(k) {
  const rows = (cols, steps) => { const l = (cols[0] || []).map((_, j) => cols.map(c => c[j])); for (let j = 1; j < l.length; j++) for (const i of steps) l[j][i] += l[j - 1][i]; return l; };
  k = { ...k, who: rows(k.who, []), dots: rows(k.dots, [0, 1, 2]), lines: rows(k.lines, [0]).map(([a, d, f]) => [a, a + d, f]) };
  const M = { ...k.M, dots: k.dots.map(([i, x, y, r, f, g]) => { const [id, text, sub, c, born, tight] = k.who[i]; return { id, tight, x: x / 10, y: y / 10, cx: x / 10, cy: y / 10, r: r / 10, f, c: k.inks[c], born, g, text, sub: sub || null }; }) }, R = M.R;
  M.lines = k.lines.map(([a, b, f]) => { const p = M.dots[a], q = M.dots[b], m = (R[p.g] + R[q.g]) / 2, s = p.g === 1 ? m / R[q.g] : m / R[p.g], o = p.g === 1 ? q : p, z = m / R[q.g]; return { p: [p.x, p.y, o.x * s, o.y * s, q.x * z, q.y * z, q.x, q.y], f, c: q.c, born: p.born }; }).concat(k.free.map(([p, f, c, born]) => ({ p, f, c: k.inks[c], born })));
  return ringBounds(M);
}
let EARLY = null, EARLY_PICK = null, TAPPED = null, READY = false; // the chart until the app takes it over, the same chart for its clicks, a button pressed too soon, and whether the app has started
function first(packed) {
  S.maybe = MAYBE0 = !!packed.maybe;
  // The marker round whatever is selected is for people using the Tab key, so it goes as soon as they click or tap.
  addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.classList.add('keys'); }, true);
  addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'), true);
  // It is drawn from the keeper's own place. For anyone else, or anywhere else, the page waits for the right one.
  if (/[?&](as|from)=/.test(location.search)) { for (const k of ['nav', 'views', 'dock', 'foot']) $('#' + k).innerHTML = ''; if (!/^(#\/?(family(\/.*)?)?)?$/.test(location.hash)) document.body.classList.remove('charting'); return; }
  if (!/^(#\/?(family(\/.*)?)?)?$/.test(location.hash)) { document.body.classList.remove('charting'); return; }
  document.documentElement.style.setProperty('--under', (innerWidth > 900 ? 0 : $('#foot').offsetHeight) + 'px'); document.documentElement.style.setProperty('--top', $('.top').offsetHeight + 'px');
  EARLY = rings($('#chart'), unpack(packed), id => EARLY_PICK.pick(id)); EARLY_PICK = EARLY; EARLY.pick = id => { location.hash = '#/family/' + id; };
  // A press before the rest has loaded is remembered, then answered.
  addEventListener('click', e => { if (READY) return; const b = e.target.closest('button'); if (b?.dataset.z) EARLY?.zoom(+b.dataset.z); else if (b?.classList.contains('fit')) EARLY?.reset(); else if (b) TAPPED = b; }, true);
}
