'use strict';
/* The Stories and Records pages. */
const words = t => t.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
const cast = c => [...new Set([...c.paras.join(' ').matchAll(/\[\[(\w+)\|/g)].map(m => m[1]))];
const docsOf = c => { const who = cast(c), named = a => a.people.filter(k => who.includes(k)).length; return c.docs ? c.docs.map(k => F.artifacts.find(a => a.id === k)) : F.artifacts.filter(a => a.img && named(a)).sort((a, b) => named(b) - named(a)).slice(0, 6); };
const looking = (x, k = 'pos') => x[k] ? ' style="object-position:50% ' + x[k] + '%"' : '';

/* Which stories have been opened, kept only in this browser. */
const READ = (() => { let s = { last: '', seen: [] }; try { s = JSON.parse(localStorage.getItem('stories')) || s; } catch { } return s; })();
const markRead = id => { READ.last = id; if (!READ.seen.includes(id)) READ.seen.push(id); try { localStorage.setItem('stories', JSON.stringify(READ)); } catch { } };
const BACK = {}; // how far down each list was when something in it was opened
const goingBack = k => { const y = BACK[k]; BACK[k] = 0; if (y) { pouring?.all(); requestAnimationFrame(() => scrollTo(0, y)); } $$('[data-list]', main).forEach(l => l.addEventListener('click', e => { if (e.target.closest('a')) BACK[k] = scrollY; })); };

/* ---------- Stories ---------- */
/* How wide a picture must be to fill its box, for picture() in pages.js. "over" is how much wider than its box a picture gets when it is a broader shape. */
const over = (ar, box) => +Math.max(1, ar / box).toFixed(3);
const TILE = { tile: ar => '(max-width:900px) calc(max(116px, min(28vw, 220px)) * ' + over(ar, 4 / 3) + '), ' + round1(354 * over(ar, 1.5)) + 'px', lead: ar => '(max-width:900px) calc(100vw * ' + over(ar, 1.6) + '), ' + round1(Math.max(715, 640 * ar)) + 'px', turn: ar => round1(132 * over(ar, 1.5)) + 'px' };
const heroW = ar => 'max(min(1084px, 100vw), calc(min(500px, max(230px, 46vw)) * ' + +ar.toFixed(3) + '))';
function shot(c, kind) {
  const k = c.shot || c.pics?.[0]?.[1], x = F.pictures[k], d = !x && !c.quote && docsOf(c).find(a => a.img);
  return x ? '<span class="im"><img ' + picture('pictures', x.file, x.w, x.h, TILE[kind]) + ' alt="" loading="lazy"' + looking(x) + '></span>' : d ? '<span class="im"><img ' + picture('scans', ...d.img[0].slice(0, 3), TILE[kind]) + ' alt="" loading="lazy"' + looking(d) + '></span>' : '<span class="im q"><q>' + esc(c.quote || c.when) + '</q></span>';
}
const tile = (x, n, l) => '<a class="tile' + (!n ? ' lead' + (l.length < 3 ? ' low' : '') : n === l.length - 1 && l.length % 3 === 1 ? ' wide' : '') + '" href="#/stories/' + x.id + '">' + shot(x, n ? 'tile' : 'lead') + '<span class="tx"><b>' + esc(x.title) + '</b><span class="dek">' + esc(x.dek) + '</span><small>' + esc(x.when) + (READ.seen.includes(x.id) ? ' · Read' : '') + '</small></span></a>';
const shelf = p => { const l = F.chapters.filter(x => x.part === p.title); return '<section class="shelf"><h2>' + esc(p.title) + '</h2>' + (p.note ? '<p>' + esc(p.note) + '</p>' : '') + '<div class="tiles" data-list>' + l.map(tile).join('') + '</div></section>'; };
function stories(id) {
  const all = F.chapters, i = all.findIndex(x => x.id === id), c = all[i];
  if (!c) {
    const last = all.findIndex(x => x.id === READ.last), on = last >= 0 && all.slice(last + 1).concat(all.slice(0, last)).find(x => !READ.seen.includes(x.id)), go = on || (last < 0 && all[0] || null);
    main.innerHTML = '<h1>Family stories</h1><p class="lede">' + (all.length ? count1(all.length, 'short story', 'short stories') + ' written from the records. Anything that rests only on family memory says so.' : 'No stories have been written yet.') + '</p>' + (go ? '<p class="acts"><a class="btn dark" href="#/stories/' + go.id + '">' + (on ? 'Carry on with ' : 'Start with ') + '“' + esc(go.title) + '”</a></p>' : '') +
      F.parts.map(shelf).join('');
    goingBack('stories'); return;
  }
  markRead(id);
  const pics = (c.pics || []).slice(), at = Math.max(0, pics.findIndex(x => x[1] === c.shot)), first = pics[at] && F.pictures[pics[at][1]], hero = first && first.w / first.h > 1.15 ? pics.splice(at, 1)[0] : null, who = cast(c).map(k => P.get(k)), docs = docsOf(c), mins = Math.max(1, Math.round(words(c.paras.join(' ')).split(/\s+/).length / 220));
  const para = (t, n) => { const m = t.match(/^(How sure is this\?|How do we know\?) ([^]*)$/); return (m ? '<section class="proof"><h2>' + m[1] + '</h2><p>' + rich(m[2]) + '</p></section>' : '<p>' + rich(t) + '</p>') + pics.filter(x => x[0] === n).map(x => fig(x[1], whole1(480))).join(''); };
  const turn = (x, word) => x ? '<a class="turn ' + word.toLowerCase() + '" href="#/stories/' + x.id + '">' + shot(x, 'turn') + '<span><small>' + word + ' story</small><b>' + esc(x.title) + '</b></span></a>' : '';
  main.innerHTML = '<article class="story"><header><p class="crumbs"><a href="#/stories">All stories</a></p><h1>' + esc(c.title) + '</h1><p class="dek">' + esc(c.dek) + '</p><p class="muted">' + esc(c.when) + ' · ' + mins + ' minute read</p></header>' + (hero ? '<div class="hero">' + fig(hero[1], heroW) + '</div>' : '') +
    '<div class="prose">' + c.paras.map(para).join('') + '</div><aside class="side"><section><h2>In this story</h2><ul>' + who.map(p => famLi(p, esc(relates(p)))).join('') + '</ul></section></aside>' +
    (docs.length ? '<section class="behind"><h2>' + (c.docs ? 'Records behind it' : 'Records of these people') + '</h2>' + thumbs(docs) + '</section>' : '') + '<nav class="turns" aria-label="More stories">' + turn(all[i - 1], 'Previous') + turn(all[i + 1], 'Next') + '</nav></article>';
}

/* ---------- Records ---------- */
const PICK = { q: '', fam: '', kind: '', old: false };
const KINDS = [...new Set(F.artifacts.map(a => a.kind))].map(k => [k, F.artifacts.filter(a => a.kind === k).length]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
const century = y => y == null ? 'No date given' : y >= 1000 ? Math.floor(y / 100) + '00s' : 'Before 1000';
function picked(skip) {
  const w = plain(PICK.q).split(/[^a-z0-9]+/).filter(Boolean), dir = PICK.old ? 1 : -1;
  return F.artifacts.filter(a => (skip === 'fam' || !PICK.fam || a.people.some(p => P.get(p).line === PICK.fam)) && (skip === 'kind' || !PICK.kind || a.kind === PICK.kind) && (!w.length || (t => w.every(x => t.includes(x)))(a.words ||= plain([a.title, a.date, a.place, a.type, a.kind, a.analysis, ...a.people.map(p => P.get(p).name), ...a.rows.flat()].join(' ')))))
    .sort((a, b) => (a.year == null) - (b.year == null) || dir * (a.year - b.year));
}
const ratio = (w, h) => Math.min(2.1, Math.max(.74, w / h));
const sheetW = r => ar => '(max-width:600px) calc((50vw - 23px) * ' + over(ar, 4 / 3) + '), ' + round1(320 * Math.max(r, ar)) + 'px';
function sheet(a) {
  const [f, w, h] = a.img?.[a.cover || 0] || [], r = a.img ? ratio(w, h) : 1.25;
  return '<a href="#/records/' + a.id + '" style="--r:' + r.toFixed(3) + '">' + (a.img ? '<img ' + picture('scans', f, w, h, sheetW(r)) + ' alt="" loading="lazy"' + (w / h > 2.1 ? ' style="object-position:' + (a.at || 0) + '% 50%"' : looking(a)) + '>' : '<span class="slip">' + a.rows.slice(0, 7).map(x => '<span>' + esc(x.filter(Boolean).slice(0, 3).join(' · ')) + '</span>').join('') + '</span>') + '<b>' + esc(a.title) + '</b><small>' + esc(a.hyp ? 'A lead, not proof' : a.date) + '</small></a>';
}
function records(id) {
  const a = F.artifacts.find(x => x.id === id); if (a) return record(a);
  const typed = F.artifacts.filter(x => !x.img).length, best = F.artifacts.length > 6 ? (F.meta.best || []).map(k => F.artifacts.find(x => x.id === k)) : [], pics = Object.keys(F.pictures).length;
  main.innerHTML = '<h1>Records</h1><p class="lede">' + count1(F.artifacts.length, 'record') + ' behind the tree' + (typed ? '. ' + (typed === F.artifacts.length ? 'They are typed out, with no picture' : typed + (typed === 1 ? ' is' : ' are') + ' typed out, with no picture') : '') + '.' + (pics ? ' There are also <a href="#/pictures">pictures of places and things</a>.' : '') + (OFF.has('research') ? '' : ' See <a href="#/research">how sure we are</a> of what they tell us.') + '</p>' +
    '<form class="picks" role="search"><label class="sr" for="rq">Search the records</label><input id="rq" type="search" autocomplete="off" placeholder="Search names, places and words in the records"><div id="rfs"></div>' + choice('ro', 'Order', PICK.old ? '1' : '', [['', [['', 'Newest first'], ['1', 'Oldest first']]]], true) + '</form><div class="kinds" role="group" aria-label="Kind of record"></div><p class="muted tally" aria-live="polite"></p>' +
    '<section class="best" data-list' + (best.length ? '' : ' hidden') + '><h2>Start with these</h2><div class="wall">' + best.map(sheet).join('') + '</div></section><div id="found" data-list></div>';
  const q = $('#rq'); q.value = PICK.q;
  let drawn = null; const draw = () => {
    const l = picked(), any = PICK.q || PICK.fam || PICK.kind, lines = picked('fam'), kinds = picked('kind');
    const held = document.activeElement?.id === 'rf'; $('#rfs').innerHTML = choice('rf', 'Family', PICK.fam || '', [['', [['', 'All families'], ...Object.entries(LINES).map(([k, t]) => [k, t, lines.filter(a => a.people.some(p => P.get(p).line === k)).length])]]], true); if (held) $('#rf').focus({ preventScroll: true });
    $('#rf').addEventListener('pick', e => { PICK.fam = e.detail; draw(); });
    $('.kinds').innerHTML = [['', 'Everything', kinds.length], ...KINDS.map(k => [k, k, kinds.filter(a => a.kind === k).length])].map(([k, t, n]) => '<button type="button" class="chip" data-k="' + esc(k) + '" aria-pressed="' + (PICK.kind === k) + '"' + (n || PICK.kind === k ? '' : ' disabled') + '>' + esc(t) + ' <i>' + n + '</i></button>').join('');
    $('.tally').innerHTML = any ? esc(count1(l.length, 'record')) + ' <button type="button" class="see" id="rx">Clear</button>' : ''; $('.best').hidden = !!any || !best.length;
    const by = new Map(); for (const a of l) { const k = century(a.year); by.set(k, [...(by.get(k) || []), a]); }
    // Typing another letter often leaves the same records, and then nothing is drawn again. Otherwise the first centuries show at once and the rest follow.
    const same = l.map(a => a.id).join(); if (same !== drawn) { drawn = same; const parts = [...by].map(([k, x]) => '<section><h2>' + k + ' <small>' + x.length + '</small></h2><div class="wall">' + x.map(sheet).join('') + '</div></section>'); if (l.length) pour(parts[0], parts.slice(1), () => {}, $('#found')); else pour('<p class="none1">No record matches all of that. Try a surname, a village or a year, or clear the filters.</p>', [], () => {}, $('#found')); }
    $$('.kinds button').forEach(b => b.onclick = () => { PICK.kind = b.dataset.k; draw(); $$('.kinds button').find(x => x.dataset.k === PICK.kind).focus({ preventScroll: true }); });
    if ($('#rx')) $('#rx').onclick = () => { PICK.q = PICK.fam = PICK.kind = q.value = ''; draw(); q.focus(); };
  };
  q.oninput = () => { PICK.q = q.value; draw(); }; $('#ro').addEventListener('pick', e => { PICK.old = !!e.detail; draw(); }); $('.picks').onsubmit = e => e.preventDefault();
  draw(); goingBack('records');
}
const scanW = shape => (ar, w) => shape === 'tall' ? 'min(544px, 100vw)' : (ar > 2.6 ? '(max-width:600px) ' + round1(150 * ar) + 'px, ' : '') + whole1(576)(ar, w);
function record(a) {
  const s = F.sources[a.src], ev = P.get(a.people[0])?.facts.find(f => f.src.includes(a.src) && MAPPED(f.place) && !OFF.has('places')), near = F.artifacts.filter(x => x !== a).map(x => [x.people.filter(p => a.people.includes(p)).length, x]).filter(x => x[0]).sort((x, y) => y[0] - x[0]).slice(0, 6).map(x => x[1]);
  let l = picked(); if (!l.includes(a)) l = F.artifacts.slice().sort((x, y) => (x.year == null) - (y.year == null) || y.year - x.year); const i = l.indexOf(a), any = l.length < F.artifacts.length;
  const shape = !a.img ? 'typed' : Math.max(...a.img.map(x => x[1] / x[2])) < 1.3 ? 'tall' : 'broad';
  const scans = a.img ? '<div class="scans">' + a.img.map(([f, w, h], n) => '<a href="scans/' + f + '" target="_blank" data-n="' + n + '"' + (w / h > 2.6 ? ' class="long"' : '') + '><img ' + picture('scans', f, w, h, scanW(shape), true) + ' width="' + w + '" height="' + h + '" alt="' + esc(a.title + (a.img.length > 1 ? ', page ' + (n + 1) : '') + ': picture of the original. Open it to zoom in') + '"' + ' style="aspect-ratio:' + w + '/' + h + '"' + '></a>').join('') + '<p class="muted">' + (a.img.length > 1 ? a.img.length + ' pictures. ' : '') + 'Select a picture to zoom in.</p></div>' : '';
  const side = '<aside class="side"><section><h2>People</h2><ul>' + a.people.map(x => famLi(P.get(x), esc(relates(P.get(x))))).join('') + '</ul></section>' + (ev ? '<section><a class="btn" href="#/places/@' + ev.place + '">Show on map</a></section>' : '') + '</aside>';
  const text = '<div class="told"><h2>What it tells us</h2><p class="bio">' + esc(a.analysis) + '</p><h2>What it says</h2>' + table(a.head, a.rows, a.original ? 'heb' : '') + '<p class="muted">' + esc(s.cite) + (s.url ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">Open the source site</a>' : '') + '</p></div>';
  const step = (x, word) => x ? '<a class="turn ' + word.toLowerCase() + '" href="#/records/' + x.id + '"><span><small>' + word + ' record</small><b>' + esc(x.title) + '</b></span></a>' : '';
  main.innerHTML = '<p class="crumbs"><a href="#/records">' + (any ? 'Back to ' + esc(count1(l.length, 'record')) : 'All records') + '</a></p><h1>' + esc(a.title) + '</h1><p class="lede">' + esc([a.type, a.date, a.place].filter(Boolean).join(' · ')) + '</p>' + (a.hyp ? '<p>' + badge('Possible') + ' <span class="muted">a lead, not proof</span></p>' : '') +
    '<div class="rec ' + shape + '">' + scans + text + side + '</div>' + (near.length ? '<section class="behind"><h2>Related records</h2>' + thumbs(near) + '</section>' : '') + '<nav class="turns" aria-label="More records">' + step(l[i - 1], 'Previous') + step(l[i + 1], 'Next') + '</nav>';
  $$('.scans a', main).forEach(x => x.onclick = e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); magnify(a, +x.dataset.n); });
}

/* The first pictures of Records and Stories, which are fetched before anyone asks for them. */
const coming = () => [(F.meta.best || []).map(k => F.artifacts.find(x => x.id === k)).concat(picked().slice(0, 20)).map(sheet).join(''), F.parts.slice(0, 3).map(shelf).join('')];

/* A close look at a scan: wheel, pinch, drag, double-click, buttons or keys. */
function magnify(a, n) {
  const d = document.createElement('dialog'); d.className = 'viewer'; d.setAttribute('aria-label', a.title);
  d.innerHTML = '<div class="stage"><img alt=""></div><div class="bar2"><span></span><button data-do="prev" aria-label="Previous picture">‹</button><button data-do="next" aria-label="Next picture">›</button><button data-do="out" aria-label="Zoom out">−</button><button data-do="fit">Fit</button><button data-do="in" aria-label="Zoom in">+</button><button data-do="close" aria-label="Close">✕</button></div>';
  document.body.append(d); const stage = $('.stage', d), img = $('img', d), many = a.img.length > 1; let k = 1, x = 0, y = 0, base = 1, W, H; const down = new Map();
  $$('[data-do=prev],[data-do=next]', d).forEach(b => { b.hidden = !many; });
  const set = () => { const s = stage.getBoundingClientRect(), w = W * k, h = H * k; x = w <= s.width ? (s.width - w) / 2 : Math.min(0, Math.max(s.width - w, x)); y = h <= s.height ? (s.height - h) / 2 : Math.min(0, Math.max(s.height - h, y)); img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')'; };
  const zoom = (f, cx, cy) => { const s = stage.getBoundingClientRect(), px = (cx ?? s.left + s.width / 2) - s.left, py = (cy ?? s.top + s.height / 2) - s.top, to = Math.min(Math.max(4, base * 6), Math.max(base, k * f)); x = px - (px - x) * to / k; y = py - (py - y) * to / k; k = to; set(); };
  const load = m => { n = (m + a.img.length) % a.img.length; const [f, w, h] = a.img[n], s = stage.getBoundingClientRect(); W = w; H = h; img.src = 'scans/' + f; img.width = w; img.height = h; img.alt = a.title + (many ? ', page ' + (n + 1) : ''); base = Math.min(s.width / w, s.height / h); k = w / h > 2.6 ? Math.max(base, Math.min(1, s.height * .45 / h)) : base; x = y = 0; $('.bar2 span', d).textContent = many ? n + 1 + ' of ' + a.img.length : ''; set(); };
  const act = { prev: () => load(n - 1), next: () => load(n + 1), in: () => zoom(1.5), out: () => zoom(1 / 1.5), fit: () => { k = base; set(); }, close: () => d.close() };
  $('.bar2', d).onclick = e => act[e.target.dataset?.do]?.();
  stage.onwheel = e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018)), e.clientX, e.clientY); };
  stage.ondblclick = e => k > base * 1.05 ? act.fit() : zoom(3, e.clientX, e.clientY);
  stage.onpointerdown = e => { stage.setPointerCapture(e.pointerId); down.set(e.pointerId, [e.clientX, e.clientY]); };
  stage.onpointermove = e => { const was = down.get(e.pointerId); if (!was) return; const now = [e.clientX, e.clientY];
    if (down.size === 1) { x += now[0] - was[0]; y += now[1] - was[1]; set(); }
    else { const o = [...down].find(([p]) => p !== e.pointerId)[1], gap = p => Math.hypot(p[0] - o[0], p[1] - o[1]); zoom(gap(now) / Math.max(1, gap(was)), (now[0] + o[0]) / 2, (now[1] + o[1]) / 2); }
    down.set(e.pointerId, now); };
  stage.onpointerup = stage.onpointercancel = e => down.delete(e.pointerId);
  d.onkeydown = e => { const m = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key];
    if (m) { e.preventDefault(); if (many && m[0] && k <= base * 1.01) load(n - Math.sign(m[0])); else { x += m[0]; y += m[1]; set(); } } else if (e.key === '+' || e.key === '=') act.in(); else if (e.key === '-') act.out(); else if (e.key === '0') act.fit(); };
  const again = () => load(n), away = () => d.close(); addEventListener('resize', again); addEventListener('hashchange', away);
  d.onclose = () => { removeEventListener('resize', again); removeEventListener('hashchange', away); d.remove(); $('.scans a[data-n="' + n + '"]', main)?.focus({ preventScroll: true }); };
  d.showModal(); load(n); $('[data-do=close]', d).focus();
}
