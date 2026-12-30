'use strict';
/* The Stories and Records pages: one tab, with a switch between them. */
const words = t => t.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
const cast = c => [...new Set([...c.paras.join(' ').matchAll(/\[\[(\w+)\|/g)].map(m => m[1]))];
const docsOf = c => (OFF.has('records') ? [] : c.docs || []).map(k => F.artifacts.find(a => a.id === k)).filter(Boolean); // the records someone listed for this story
const looking = (x, k = 'pos') => x[k] ? ' style="object-position:50% ' + x[k] + '%"' : '';

/* Which stories have been opened, kept only in this browser. */
const READ = (() => { let s = { last: '', seen: [] }; try { s = JSON.parse(localStorage.getItem('stories')) || s; } catch { } return s; })();
const markRead = id => { READ.last = id; if (!READ.seen.includes(id)) READ.seen.push(id); try { localStorage.setItem('stories', JSON.stringify(READ)); } catch { } };
const BACK = {}; // how far down each list was when something in it was opened
const goingBack = k => { const y = BACK[k]; BACK[k] = 0; if (y) { pouring?.all(); requestAnimationFrame(() => scrollTo(0, y)); } $$('[data-list]', main).forEach(l => l.addEventListener('click', e => { if (e.target.closest('a')) BACK[k] = scrollY; })); };

const heroW = ar => 'max(min(1084px, 100vw), calc(min(500px, max(230px, 46vw)) * ' + +ar.toFixed(3) + '))';
const KINDS = [...new Set(F.artifacts.map(a => a.kind))].map(k => [k, F.artifacts.filter(a => a.kind === k).length]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
const century = y => y == null ? 'No date given' : y >= 1000 ? Math.floor(y / 100) + '00s' : 'Before 1000';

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

const { stories, records, coming, seek, why, asked, flat, sorted1 } = (() => { // "seek" is how words are matched, for any other search on the site
const svg = d => '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="' + d + '"/></svg>', X = svg('m5 5 10 10M15 5 5 15'), MORE = svg('m5.500 8 4.500 4.500L14.500 8'), BOOK = svg('M10 5.500C8 4 5.500 4 3.500 4.500v11C5.500 15 8 15 10 16.500c2-1.500 4.500-1.500 6.500-1v-11C14.500 4 12 4 10 5.500zM10 5.500v11'), PAGE = svg('M5 2.500h7l3.500 3.500v11.500H5zM12 2.500V6h3.500M8 10h5M8 13h5'), LENS = svg('M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12M13.500 13.500 17 17');
const HOW = /^(How sure is this\?|How do we know\?) ([^]*)$/;

/* ---------- Who a story or a paper is about, as the reader would say it ---------- */
const far = p => { const r = p && MINE.role(p); return !p ? 99 : p === READER ? 0 : !r ? 99 : MINE.gen(p) + (r === 'ancestor' ? 0 : r === 'possible' ? 2 : .5); };
const nearest = l => l.map(k => P.get(k)).filter(Boolean).reduce((m, p) => !m || far(p) < far(m) ? p : m, null);
const about = c => { const l = [...c.paras.join(' ').matchAll(/\[\[(\w+)\|(\w+)/g)], t = c.title + ' ' + c.dek, hit = l.find(m => new RegExp('\\b' + m[2] + '\\b').test(t)); return P.get((hit || l[0] || [])[1]); }, who = p => p ? p === READER ? 'You' : relates(p) || p.name : '';
const onIt = a => { const p = P.get(a.people[0]); return p && MINE.role(p) ? p : nearest(a.people); }; // whose paper it is
const short1 = s => s.replace(/, .*/, '');
/* A paper listed for a story stands beside the paragraph that gives its year. If several do, it's the one sharing most words with the paper's title. The others wait at the end. Papers nobody listed are only "about" the person: the page never says they back the story up. */
const says = (t, y) => new RegExp('\\b' + y + '\\b(?! [A-Z]\\w+ (Street|Avenue|Highway|Road|Place|Parkway|Boulevard))').test(t); // the year 1927, not the house at 1927 Harbour Road
const beside = (c, a) => { let n = -1, top = -1; const w = [...new Set(plain(a.title).match(/[a-z]{4,}|\d+/g))].filter(x => x !== String(a.year)); if (a.year) c.paras.forEach((t, i) => { if (HOW.test(t) || !says(t, a.year)) return; const s = plain(words(t)), k = w.filter(x => new RegExp('\\b' + x + '\\b').test(s)).length; if (k > top) { top = k; n = i; } }); return n; };
const LAID = new Map(), lay = c => {
  if (LAID.has(c.id)) return LAID.get(c.id); const at = c.paras.map(() => []), rest = [];
  const own = c.docs?.length; for (const a of own ? docsOf(c) : F.artifacts.filter(a => !OFF.has('records') && a.img && about(c) && a.people.includes(about(c).id))) {
    const n = own ? beside(c, a) : -1;
    if (n >= 0 && a.img && at[n].length < 2) at[n].push(a); else rest.push(a);
  }
  at.forEach((l, n) => l.sort((a, b) => c.paras[n].indexOf(a.year) - c.paras[n].indexOf(b.year))); const out = { at, rest, all: [...at.flat(), ...rest] }; LAID.set(c.id, out); return out;
};
const toldIn = a => OFF.has('stories') ? [] : F.chapters.filter(c => c.docs?.includes(a.id));

/* ---------- Small parts ---------- */
const thumb = (a, w) => a.img ? '<img ' + picture('scans', ...a.img[a.cover || 0].slice(0, 3), () => w + 'px') + ' alt="" loading="lazy">' : '<i>' + PAGE + '</i>';
const scan = (a, w) => '<span class="mat' + (!a.img ? ' typed' : (i => i[1] / i[2] > 2.4 ? ' strip2' : '')(a.img[a.cover || 0])) + '">' + (!a.img && w > 200 && a.rows.length ? '<q>' + a.rows.slice(0, 3).map(x => '<span>' + esc(x.filter(Boolean).join(' · ')) + '</span>').join('') + '</q>' : thumb(a, w)) + '</span>';
const face = (c, w, big) => { const k = c.shot || c.pics?.[0]?.[1], x = F.pictures[k], d = !x && lay(c).all.find(a => a.img); return x ? '<span class="shot2"><img ' + picture('pictures', x.file, x.w, x.h, ar => Math.ceil(w * Math.max(1, ar / 1.4)) + 'px') + ' alt=""' + (big ? '' : ' loading="lazy"') + looking(x) + '></span>' : d ? '<span class="shot2 doc' + ((i => i[1] / i[2] > 1.1)(d.img[d.cover || 0]) ? ' whole' : '') + '">' + thumb(d, w) + '</span>' : '<span class="shot2 words"><q>' + esc(c.quote || c.title) + '</q>' + BOOK + '</span>'; };
const read = c => READ.seen.includes(c.id) ? ' · Read' : '';
const card = (c, w = 340) => '<a class="sc" href="#/stories/' + c.id + '">' + face(c, w) + '<span class="sw"><b>' + esc(c.title) + '</b><small>' + (about(c) ? esc(short1(who(about(c)))) + ' · ' : '') + esc(c.when) + read(c) + '</small><span class="dk">' + esc(c.dek) + '</span></span></a>';
const row = (a, w) => { const p = onIt(a); return '<a class="rr" href="#/records/' + a.id + '">' + scan(a, 120) + '<span class="sw"><b>' + esc(a.title) + '</b><small>' + [esc(a.type), p && esc(short1(who(p))), tight(dated(a))].filter(Boolean).join(DOT) + '</small>' + because(a, w) + (l => l.length ? '<small class="lk1">In ' + (l.length > 1 ? l.length + ' stories' : 'the story “' + esc(l[0].title) + '”') + '</small>' : '')(toldIn(a)) + '</span></a>'; };
const DOT = '\u00a0· ', tight = t => t.length < 20 ? '<span class="nb">' + t + '</span>' : t; // a short date stays on one line
const dated = a => esc(a.hyp ? 'A lead, not proof' : a.date), lead1 = a => a.hyp ? '<p>' + badge('Possible') + ' <span class="muted">a lead, not proof</span></p>' : '';
const slip = a => '<a class="pc" data-paper="' + a.id + '" href="#/records/' + a.id + '">' + scan(a, 270) + '<span class="sw"><b>' + esc(a.title) + '</b><small>' + dated(a) + '</small></span></a>';
const sheet1 = a => '<a class="pc" href="#/records/' + a.id + '">' + scan(a, 270) + '<span class="sw"><b>' + esc(a.title) + '</b><small>' + (p => p ? esc(short1(who(p))) + ' · ' : '')(onIt(a)) + tight(dated(a)) + '</small></span></a>';
const names = l => '<ul class="who2">' + [...l].sort((a, b) => far(a) - far(b)).map(p => famLi(p, esc(who(p)))).join('') + '</ul>';
const BOTH = () => !OFF.has('stories') && !OFF.has('records'); // a family may have only one of them, or have switched one off
const swap = on => !BOTH() ? '' : '<nav class="swap" aria-label="Stories or records"><a href="#/stories" data-all hidden><span>All</span></a><a data-on="stories" href="#/stories"' + (on === 's' ? ' aria-current="page"' : '') + '>' + BOOK + '<span>Stories</span></a><a data-on="records" href="#/records"' + (on === 'r' ? ' aria-current="page"' : '') + '>' + PAGE + '<span>Records</span></a></nav>';
const top = () => '<header class="hd2"><h1>' + (BOTH() ? 'Stories and records' : OFF.has('stories') ? 'Records' : 'Stories') + '</h1></header>';
const more = (l, most, draw, what) => l.slice(0, most).map(draw).join('') + (l.length > most ? '<button type="button" class="btn all2" data-n="' + most + '">Show all ' + l.length + ' ' + what + MORE + '</button>' : '');
/* "Show all" opens the rest in place and puts the keyboard on the first new one. What was opened stays open when you come back. */
const OPENED = new Set(), opens = (box, l, most, draw, what, key) => { const fill = all => { box.innerHTML = more(l, all ? 1e6 : most, draw, what); const b = $('.all2', box); if (b) b.onclick = () => { OPENED.add(key); fill(true); box.children[most]?.focus({ preventScroll: true }); }; }; fill(OPENED.has(key)); };

/* ---------- The stories page ---------- */
const inOrder = () => F.parts.map(p => ({ ...p, l: F.chapters.filter(c => c.part === p.title).sort((a, b) => far(about(a)) - far(about(b))) }));
const goOn = l => { const last = l.findIndex(c => c.id === READ.last), on = last >= 0 && l.slice(last + 1).concat(l.slice(0, last)).find(c => !READ.seen.includes(c.id)); return on ? [on, 'Read the next story'] : [l[0], last < 0 ? 'Start with this story' : 'Read it again']; };
const mins = c => Math.max(1, Math.round(words(c.paras.join(' ')).split(/\s+/).length / 220));
const first1 = (c, say) => '<a class="ft" href="#/stories/' + c.id + '">' + face(c, 700, 1) + '<span class="sw"><b>' + esc(c.title) + '</b><span class="dk">' + esc(c.dek) + '</span>' + (about(c) ? '<small>About ' + esc(who(about(c)).replace(/^Your/, 'your').replace(/^You$/, 'you')) + '</small>' : '') + '<span class="btn dark">' + say + '</span></span></a>';
let PICKED = null;
function storyList() {
  const parts = inOrder(), [go, say] = PICKED ||= goOn(parts.flatMap(p => p.l)); // the same one until the site is opened again, so the page doesn't change under someone going back
  main.innerHTML = '<div class="sr2">' + top() + bar('s') + '<div id="rest2">' + first1(go, say) + parts.map((p, i) => '<section class="pt"><h2>' + esc(p.title) + '</h2>' + (p.note ? '<p>' + esc(p.note) + '</p>' : '') + '<div class="g3" data-list data-i="' + i + '"></div></section>').join('') + '</div><div class="fl" hidden></div></div>';
  $$('.g3', main).forEach(b => { const p = parts[b.dataset.i], l = p.l.filter(c => c !== go); b.classList.toggle('four', l.length === 4); opens(b, l, l.length < 5 ? 4 : 3, c => card(c), 'stories', p.title); });
  asking('stories');
}

/* ---------- The records page ---------- */
let LISTED = [], LISTAT = null, OPEN = false; const NONE = { who: '', fam: '', kind: '', old: false, one: false }, CHOSEN = { ...NONE };
/* What was typed and picked stays with the page, so going back or reloading finds it again. */
const note1 = o => { try { history.replaceState({ ...history.state, ...o }, ''); } catch { } }; // Safari allows only so many a minute
/* Every word typed has to begin a word in the text: "war" finds "War" and "warden", not "toward". "Postcards" also finds "postcard", and "grandfather" leaves out great-grandfathers. */
const flat = t => ' ' + plain(t).replace(/['’]/g, '').replace(/\b(\d\d?) ?[×x] great[- ]+(\w+)/g, (m, n, w) => n + ' great' + w + ' ' + 'great'.repeat(n) + w).replace(/\bgreat[- ‑]+(?=great|gran|aunt|uncle|n)/g, 'great').replace(/[^a-z0-9]+/g, ' ') + ' ', asked = q => flat(q).split(' ').filter(x => x && !/^(my|your?|the|and|of)$/.test(x)), stem = x => x.length > 3 && /[^s]s$/.test(x) ? x.slice(0, -1) : x;
/* What people call each other: "great-granny" is a great-grandmother, and "grandparents" are both. */
const CALLED = new Map(Object.entries({ mother: 'mum mom mam mummy mommy parent', father: 'dad daddy parent', grandmother: 'grandma granny nan nana nanna grandparent', grandfather: 'grandpa grandad granddad grandparent', aunt: 'auntie aunty', brother: 'sibling', sister: 'sibling', son: 'child children kid', daughter: 'child children kid' }).flatMap(([k, l]) => l.split(' ').map(x => [x, k])).reduce((m, [x, k]) => m.set(x, [...(m.get(x) || []), k]), new Map()));
const also = x => { const [, g, y] = x.match(/^((?:great)*)(.*)$/); return (CALLED.get(y) || []).map(k => g + k); }, KINWORD = /^(great)*(grand)?(mother|father|aunt|uncle|sister|brother|cousin|son|daughter|wife|husband|nephew|niece)$/, isKin = x => KINWORD.test(x) || also(x).length > 0;
/* A 2× great-grandmother is found by "2x great grandmother" and by "great great grandmother". */
const has1 = (t, x) => t.includes(' ' + x) || also(x).some(y => t.includes(' ' + y)), hit = q => { const w = asked(q).map(stem), either = w.length > 1 && w.every(isKin); const t1 = t => either ? w.some(x => has1(t, x)) : w.every(x => has1(t, x)); t1.w = w; return t1; }; // "mum and dad" is either of them
const wordsOf = a => a.words ||= flat([a.title, a.date, a.place, a.type, a.kind, a.analysis, ...a.people.flatMap(p => [P.get(p).name, who(P.get(p))]), ...a.rows.flat()].join(' '));
const toldOf = c => c.words ||= flat([c.title, c.dek, c.when, words(c.paras.join(' ')), ...cast(c).flatMap(k => [P.get(k).name, who(P.get(k))])].join(' '));
/* A screen reader hears how many were found from a line that stays put while the results change. */
const tell = t => { const e = $('#rsay'); if (e) e.textContent = t; };
/* ---------- One row for searching and narrowing, the same on both pages ---------- */
const big = () => document.documentElement.classList.contains('big');
const FUNNEL = svg('M3 5h14M6 10h8M8.500 15h3');
const bar = on => '<div class="bar"><p class="sr" id="rsay" role="status"></p><form class="fnd" role="search"><label class="sr" for="rq">Search stories and records</label>' + LENS + '<input id="rq" type="search" autocomplete="off" spellcheck="false" placeholder="' + (big() ? 'Name' : innerWidth < 360 ? 'Name or place' : 'Person, place or year') + '"><button type="button" class="sh" aria-label="Clear the search" hidden>' + X + '</button></form><button type="button" class="btn flt" aria-controls="picks">' + FUNNEL + '<span>Filter</span></button><div id="picks"></div>' + swap(on) + '</div>';
const castOf = c => c.cast1 ||= cast(c), sides = { stories: { all: () => OFF.has('stories') ? [] : F.chapters, text: c => toldOf(c), who: castOf, fam: c => castOf(c).map(k => P.get(k)?.line) }, records: { all: () => OFF.has('records') ? [] : F.artifacts, text: a => wordsOf(a), who: a => a.people, fam: a => a.people.map(k => P.get(k).line), kind: a => [a.kind] } }, ONE = { stories: ['story', 'stories'], records: ['record', 'records'] };
/* Everything on one side that fits what was typed and picked, apart from one filter when asked. That's how a list knows how many each of its choices would find. */
const fits = (on, t, skip) => sides[on].all().filter(x => (!t || t(sides[on].text(x))) && ['who', 'fam', 'kind'].every(w => skip === 'all' || w === skip || !CHOSEN[w] || !sides[on][w] || sides[on][w](x).includes(CHOSEN[w])));
const picked = () => ['who', 'fam', 'kind'].filter(w => CHOSEN[w]).length;
/* How many stories and records each person is in */
let INS; const ins = () => { if (!INS) { const INS1 = new Map(); if (!F.chapters) return INS1; for (const on in ONE) for (const x of sides[on].all()) for (const k of new Set(sides[on].who(x))) if (P.get(k)) { if (!INS1.has(k)) INS1.set(k, { stories: 0, records: 0 }); INS1.get(k)[on]++; } INS = INS1; } return INS; };
const inBoth = k => { const n = ins().get(k) || { stories: 0, records: 0 }; return Object.keys(ONE).filter(on => n[on]).map(on => count1(n[on], ...ONE[on]).replace(' ', '\u00a0')).join(', ') || 'no stories or records yet'; };
/* A name, a shorter one, and the everyday name a life story opens with: "Joe was a baker". With a name, a year, a town or a word from their story narrows it down: "joe avelar". */
const keep1 = (p, k, make) => { const t = p[k] || make(); if (F.log && F.chapters) p[k] = t; return t; }; // life stories arrive later, so nothing is kept until they have
const namesOf = p => keep1(p, 'names1', () => [p.name, p.short, (p.bio || p.card || '').match(/^(?!(?:The|Her|His|Hers|She|He|This|That|Two|One|By|If|When|An|In|At|On|As|It|We|You|All|Family|Letters|Little|Nothing|Nobody|English)\b)([A-Z][a-z]+)(?:’s)? [a-z]/)?.[1]].filter(Boolean).join(' '));
const lifeOf = p => keep1(p, 'life1', () => flat([words(p.bio || p.card || ''), ...p.facts.map(f => f.label)].join(' '))), allOf = p => keep1(p, 'all1', () => flat([namesOf(p), who(p), p.years, ...p.facts.map(f => place(f.place))].join(' ')) + lifeOf(p));
const folk = (t, all = true) => (all ? F.people : [...ins().keys()].map(k => P.get(k))).filter(p => t(keep1(p, 'called1', () => flat(namesOf(p) + ' ' + who(p)))) || t.w.length > 1 && t(allOf(p)) && t.w.some(x => !isKin(x) && has1(flat(namesOf(p)), x))).sort((a, b) => ins().has(b.id) - ins().has(a.id) || far(a) - far(b) || (ins().get(b.id)?.stories || 0) - (ins().get(a.id)?.stories || 0) || (ins().get(b.id)?.records || 0) - (ins().get(a.id)?.records || 0));
/* Places someone in the family has a fact in, the ones with most people first */
let LIVED; const spots = t => { if (OFF.has('places')) return []; if (!LIVED) { LIVED = new Map(); for (const l of PLACED.values()) for (const k of l) LIVED.set(k, (LIVED.get(k) || 0) + 1); } return [...LIVED.keys()].filter(k => t(flat(place(k)))).sort((a, b) => LIVED.get(b) - LIVED.get(a)); };
const PIN = svg('M10 17.500s5-5 5-9a5 5 0 0 0-10 0c0 4 5 9 5 9zM10 10a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3'), spotRow = k => '<a class="chip1" href="#/places/@' + k + '"><i class="ini" aria-hidden="true">' + PIN + '</i><span><b>' + esc(town(k)) + '</b> <small>' + count1(LIVED.get(k), 'person', 'people') + ' on the map</small></span></a>';
const tryThis = (lost, clear) => (lost ? '<p class="muted">Try a first name, a surname, a village or a year.</p>' : '') + '<p class="nx1">' + (lost ? '<button type="button" class="btn lnk0">Search charts and other pages</button>' : '') + (clear ? '<button type="button" class="btn clr">Clear everything</button>' : '') + '</p>';
const firstLast = p => /^(St|Sir|Dame|A|An|The|Rev\.|Captain) /.test(p.name) || /,/.test(p.name) ? p.name : p.name.replace(/^(\S+) .* (\S+)$/, '$1 $2'); // on a button, where a middle name takes too much room
const ini = p => '<i class="ini" aria-hidden="true" style="--c:var(--d-' + hue(p) + ')">' + esc(callName(p)[0]) + '</i>';
const nameRow = p => { const on = ins().has(p.id), say = '<span><b>' + esc(p.name) + '</b> <small>' + esc(short1(who(p)) === p.name ? listYears(p.years) : short1(who(p))) + (on ? '' : DOT + 'Open page') + '</small></span>'; return on ? '<button type="button" class="chip1" data-one="' + p.id + '">' + ini(p) + say + '</button>' : '<a class="chip1" href="#/person/' + p.id + '">' + ini(p) + say + '</a>'; };
const folkRow = (p, tag, more) => '<' + tag + ' data-one="' + p.id + '" ' + more + '>' + ini(p) + '<span class="sw"><b>' + esc(p.name) + '</b><small>' + esc(short1(who(p)) === p.name ? listYears(p.years) : short1(who(p))) + ' · ' + inBoth(p.id) + '</small></span></' + tag + '>';
/* Choosing a person: a short list under the button, closest family first, that narrows as you type */
function askWho(btn, start, done) {
  const d = document.createElement('dialog'); d.id = 'wp'; d.setAttribute('aria-label', 'Choose a person'); let at = 0;
  d.innerHTML = '<div class="p-top">' + LENS + '<input id="nq" type="search" role="combobox" aria-expanded="true" aria-controls="nl" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="' + (document.documentElement.classList.contains('big') ? 'Name' : 'Type a name') + '" aria-label="Type a name"><button type="button" class="sh" aria-label="Close">' + X + '</button></div><div id="nl" role="listbox" aria-label="People"></div><p class="sr" role="status"></p>'; document.body.append(d);
  const q = $('#nq', d), box = $('#nl', d), rows = () => $$('[role=option]', box), mark = (i, see) => { const l = rows(); at = l.length ? (i + l.length) % l.length : 0; l.forEach((o, j) => o.setAttribute('aria-selected', j === at)); if (l[at]) { q.setAttribute('aria-activedescendant', l[at].id); if (see) l[at].scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant'); };
  const draw = () => { const l = folk(hit(q.value), !!asked(q.value).length); box.innerHTML = l.slice(0, 40).map((p, i) => folkRow(p, 'div', 'role="option" id="wo' + i + '"')).join('') + (l.length > 40 ? '<p class="muted">' + (l.length - 40) + ' more. Type a name to find them.</p>' : '') + (l.length ? '' : '<p class="muted">Nobody by that name. Try a first name or a surname.</p>'); box.scrollTop = 0; mark(0); $('[role=status]', d).textContent = count1(l.length, 'person', 'people'); };
  const take = o => { d.close(); done(o.dataset.one); };
  q.oninput = draw; d.onclick = e => { const o = e.target.closest('[role=option]'); if (o) take(o); else if (e.target === d || e.target.closest('.sh')) d.close(); };
  box.onpointermove = e => { const i = rows().indexOf(e.target.closest('[role=option]')); if (i >= 0 && i !== at) mark(i); };
  d.onkeydown = e => { const to = { ArrowDown: at + 1, ArrowUp: at - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); mark(to, true); } else if (e.key === 'Enter' && e.target === q && !e.isComposing) { e.preventDefault(); if (rows()[at]) take(rows()[at]); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); d.close(); } };
  const away = () => d.close(), wide1 = innerWidth, sized = () => { if (innerWidth !== wide1) away(); }; addEventListener('resize', sized); addEventListener('hashchange', away); d.onclose = () => { removeEventListener('resize', sized); removeEventListener('hashchange', away); d.remove(); if (document.activeElement === document.body) $('#rw')?.focus({ preventScroll: true }); };
  q.value = start || ''; draw(); d.showModal(); q.focus();
  if (innerWidth > 600) { const r = btn.getBoundingClientRect(), w = d.offsetWidth; Object.assign(d.style, { left: Math.max(12, Math.min(r.left, innerWidth - w - 12)) + 'px', top: Math.min(r.bottom + 4, Math.max(12, innerHeight - 420)) + 'px', maxHeight: Math.min(480, innerHeight - Math.min(r.bottom + 4, Math.max(12, innerHeight - 420)) - 12) + 'px' }); }
}
/* A list of records under the centuries, 40 at a time */
function list(l, box, key, say, extra, w) {
  const dir = CHOSEN.old ? 1 : -1; l = [...l].sort((a, b) => (a.year == null) - (b.year == null) || dir * (a.year - b.year)); LISTED = l; LISTAT = { hash: location.hash, key }; box.onclick = e => { if (e.target.closest('a')) LISTAT.y = BACK[key] = scrollY; };
  let n = OPENED.has('n' + location.hash) ? 1e6 : 40;
  const draw = () => { const by = new Map(); for (const a of l.slice(0, n)) { const k = century(a.year); by.set(k, [...(by.get(k) || []), a]); }
    box.innerHTML = '<div class="tl2"><p>' + say + '</p>' + extra + (l.length > 6 ? choice('ro', 'Order', CHOSEN.old ? '1' : '', [['', [['', 'Newest first'], ['1', 'Oldest first']]]], true) : '') + '</div>' + [...by].map(([k, x]) => '<section><h2>' + k + '</h2><div class="rl" data-list>' + x.map(a => row(a, w)).join('') + '</div></section>').join('') + (l.length > n ? '<button type="button" class="btn all2">Show ' + Math.min(60, l.length - n) + ' more' + MORE + '</button>' : '');
    $('#ro', box)?.addEventListener('pick', e => { CHOSEN.old = !!e.detail; note1({ pick: { ...CHOSEN } }); list(l, box, key, say, extra, w); $('#ro').focus({ preventScroll: true }); });
    const b = $(':scope>.all2', box); if (b) b.onclick = () => { const was = n; n += 60; OPENED.add('n' + location.hash); draw(); $$('.rr', box)[was]?.focus({ preventScroll: true }); }; };
  draw();
}
/* Four papers from the closest family, at most two of one person's. Not deaths and graves. */
const nearby = () => {
  const near = F.artifacts.filter(a => a.img && !/death|grave|burial/i.test(a.kind)).map(a => [far(onIt(a)), a]).filter(x => x[0] < 99).sort((a, b) => a[0] - b[0] || (b[1].year || 0) - (a[1].year || 0)), pickd = [], per = new Map();
  for (const [, a] of near) { const p = onIt(a).id; if ((per.get(p) || 0) < 2 && pickd.length < 4) { pickd.push(a); per.set(p, (per.get(p) || 0) + 1); } }
  return pickd;
};
const kindsOf = used => {
  const all = F.artifacts, kinds = KINDS.map(x => { const l = all.filter(a => a.kind === x), best = (F.meta.best || []).map(i => all.find(a => a.id === i)).find(a => a?.kind === x); const c = best && !used.has(best) ? best : l.filter(a => a.img && !used.has(a)).sort((a, b) => far(onIt(a)) - far(onIt(b)))[0] || l[0]; return [x, l.length, c]; });
  return '<div class="kd">' + kinds.map(([x, n, a]) => '<a href="#/records/~' + encodeURIComponent(x) + '">' + scan(a, 96) + '<span class="sw"><b>' + esc(x) + '</b><small>' + n + '</small></span></a>').join('') + (n => n ? '<a href="#/pictures"><span class="mat">' + (x => '<img ' + picture('pictures', x.file, x.w, x.h, () => '96px') + ' alt="" loading="lazy">')(Object.values(F.pictures).find(x => x.w > x.h) || Object.values(F.pictures)[0]) + '</span><span class="sw"><b>Pictures of places and things</b><small>' + n + '</small></span></a>' : '')(Object.keys(F.pictures).length) + '<a href="#/records/~all"><span class="mat typed">' + PAGE + '</span><span class="sw"><b>Every record, by year</b><small>' + all.length + '</small></span></a></div>';
};
/* Why something came up: the words round the first match, or who is in it. Nothing extra if what's already shown says so. */
const near1 = (t, w) => { const l = t.split(/\s+/), is = x => asked(x).some(y => w.some(z => [z, ...also(z)].some(k => y.startsWith(k)))), mark = x => is(x) ? esc(x).replace(/^(\W*)(.*?)(\W*)$/, '$1<mark>$2</mark>$3') : esc(x), n = l.findIndex(is); if (n < 0) return ''; if (l.length < 26) return l.map(mark).join(' ');
  const i = Math.max(0, n - 6); let z = Math.min(l.length, n + 12); for (let k = z - 1; k > n && k > z - 5; k--) if (/[.?!]$/.test(l[k - 1])) { z = k; break; } return (i ? '…\u00a0' : '') + l.slice(i, z).map(mark).join(' ') + (z < l.length && !/[.?!]$/.test(l[z - 1]) ? '\u00a0…' : ''); };
const shows = (t, w) => { const x = flat(t); return w.length > 1 && w.every(isKin) ? w.some(y => has1(x, y)) : w.every(y => has1(x, y)); };
const withWho = (l, w) => { const p = l.map(k => P.get(k)).filter(Boolean).find(p => shows(p.name + ' ' + who(p), w)); return p ? 'With ' + esc(p.name) : ''; };
const quoted = (c, w) => { const top = c.title + ' ' + c.dek + ' ' + who(about(c)); return !w.length ? esc(c.dek) : shows(top, w) ? near1(c.dek, w) || esc(c.dek) : near1(words(c.paras.join(' ')), w) || esc(c.dek) + (x => x ? ' ' + x + '.' : '')(withWho(castOf(c), w)); };
const because = (a, w) => { const p = onIt(a), at = F.places[a.place]?.name || a.place || ''; if (!w?.length || shows([a.title, a.type, p && who(p), a.date].join(' '), w)) return ''; const x = shows(at, w) ? esc(at) : withWho(a.people, w) || near1([a.analysis, ...a.rows.flat()].filter(Boolean).join(' '), w) || (shows([a.title, a.type, a.date, a.kind].join(' '), w) ? esc(a.kind) : ''); return x ? '<span class="dk why">' + x + '</span>' : ''; };
const found = (c, w) => '<a class="rr fs" href="#/stories/' + c.id + '">' + face(c, 120) + '<span class="sw"><b>' + esc(c.title) + '</b><small>' + (about(c) ? esc(short1(who(about(c)))) + DOT : '') + tight(esc(c.when)) + read(c) + '</small><span class="dk">' + quoted(c, w) + '</span>' + (n => n ? '<small class="lk1">Uses ' + count1(n, 'record') + '</small>' : '')(docsOf(c).length) + '</span></a>';
/* One search for both pages. Typing or picking swaps the page for what was found, the switch says how many there are on each side, and it all goes with you. "whole" is a page that always shows a list, such as every record. */
function asking(on, whole) {
  const q = $('#rq'), fl = $('.fl', main), other = on === 'stories' ? 'records' : 'stories', here1 = () => location.hash + '?', picks = $('#picks'), flt = $('.flt', main);
  const push = to => history.pushState({ ...history.state, q: q.value.trim(), pick: { ...CHOSEN } }, '', to); // so Back undoes it
  const cross = () => { BACK['#/' + other + '?'] = 0; KEEPQ = true; CHOSEN.one = true; if (other === 'stories') CHOSEN.kind = ''; };
  let at = ''; // the address this list is on, which a change of kind rewrites
  const set = (w, v, back) => { CHOSEN[w] = v; BACK[here1()] = 0; if (w === 'who' && v) { q.value = ''; push(); }
    if (w === 'kind' && v) { CHOSEN.one = true; if (on === 'stories') { cross(); location.hash = '#/records'; return; } }
    if (whole && w === 'kind') { if (!v && !picked() && !q.value.trim()) { location.hash = '#/records'; return; } history.replaceState(history.state, '', '#/records/~' + (v ? encodeURIComponent(v) : 'all')); at = location.hash; }
    draw(); const b = $(back); (b?.offsetParent ? b : flt).focus({ preventScroll: true }); if (w === 'who' && v) see(); };
  /* With large text the row fills a phone's screen, so bring what was found up to it */
  const see = () => { const r = $('.res', fl)?.getBoundingClientRect(); if (r && r.top > (big() ? innerHeight * .6 : innerHeight - 130)) scrollBy(0, $('.bar', main).getBoundingClientRect().top - 72); };
  const clear = () => { q.value = ''; Object.assign(CHOSEN, NONE); if (whole) { note1({ q: '', pick: NONE }); location.hash = '#/records'; return; } draw(); q.focus(); };
  const both = t => !CHOSEN.one && !!(t || CHOSEN.who || CHOSEN.fam); // stories and records together
  const control = (w, id, name, any, t) => { const all = w === 'fam' ? Object.entries(LINES) : KINDS.map(k => [k, k]), from = (w === 'kind' ? ['records'] : both(t) ? Object.keys(ONE) : [on]).flatMap(o => fits(o, t, w).map(a => sides[o][w](a))), l = all.map(([k, x]) => [k, x, from.filter(a => a.includes(k)).length]).filter(x => x[2] || x[0] === CHOSEN[w]);
    return '<span class="pk' + (CHOSEN[w] ? ' on' : '') + '" data-w="' + w + '">' + choice(id, name, CHOSEN[w], [['', [['', any], ...l]]], true) + (CHOSEN[w] ? '<button type="button" class="px" aria-label="Stop narrowing by ' + name.toLowerCase() + '">' + X + '</button>' : '') + '</span>'; };
  const controls = t => { const p = P.get(CHOSEN.who); picks.innerHTML = '<span class="pk' + (p ? ' on' : '') + '" data-w="who"><span class="cw"><button type="button" id="rw" aria-haspopup="dialog"><span>' + (p ? esc(firstLast(p)) : 'Person') + '</span>' + DOWN + '</button></span>' + (p ? '<button type="button" class="px" aria-label="Stop showing only ' + esc(p.name) + '">' + X + '</button>' : '') + '</span>' + control('fam', 'rf', 'Side of the family', 'Any side', t) + (on === 'records' || BOTH() && both(t) ? control('kind', 'rk', 'Kind', 'Any kind', t) : '');
    for (const [w, id, name] of [['fam', '#rf', 'Side of the family'], ['kind', '#rk', 'Kind']]) { const b = $(id); if (!b) continue; if (!CHOSEN[w]) b.firstChild.textContent = name; b.addEventListener('pick', e => set(w, e.detail, id)); }
    picks.classList.toggle('open', OPEN); flt.setAttribute('aria-expanded', OPEN); };
  const draw = () => { let v = q.value.trim(), w = asked(v).map(stem), t = w.length ? hit(v) : null, hint = '', used = v; ASKED = v; FOUND = []; LISTED = []; $('.fnd .sh').hidden = !q.value; if (!t && !picked() && !whole) CHOSEN.one = false;
    const { ...pick } = CHOSEN; if ((history.state?.q || '') !== v || JSON.stringify(history.state?.pick || { ...NONE, one: !!whole }) !== JSON.stringify(pick)) note1({ q: v, pick });
    let n = { stories: fits('stories', t), records: fits('records', t) }, ppl = t && !CHOSEN.who && v.length > 1 ? folk(t) : [], where = t && !CHOSEN.who && !CHOSEN.fam && v.length > 1 ? spots(t) : [];
    if (t && !n.stories.length && !n.records.length && !ppl.length && !where.length) { const near = asked(v).map(closest).join(' '); if (near !== asked(v).join(' ')) { const t2 = hit(near), m = { stories: fits('stories', t2), records: fits('records', t2) }, side = CHOSEN.who ? [] : folk(t2).filter(p => !CHOSEN.fam || p.line === CHOSEN.fam), spot = CHOSEN.who || CHOSEN.fam ? [] : spots(t2); if (m.stories.length || m.records.length || side.length || spot.length) { hint = '<p class="muted">Nothing matches “' + esc(v) + '”. Showing <b>' + esc(asked(near).map(spoken).join(' ')) + '</b> instead.</p>'; n = m; t = t2; used = near; w = asked(near).map(stem); ppl = side; where = spot; } } }
    if (CHOSEN.fam) ppl = ppl.filter(p => p.line === CHOSEN.fam);
    const some = !!t || picked() > 0, on1 = some || whole; controls(t); if ($('#rest2')) $('#rest2').hidden = on1; fl.hidden = !on1; const all = both(t), any = t || CHOSEN.who || CHOSEN.fam;
    $('.swap', main)?.classList.toggle('tri', !!any); $$('.swap a', main).forEach(a => { const k = a.dataset.on, now = k ? !all && k === on : all; if (!k) a.hidden = !any; now ? a.setAttribute('aria-current', any ? 'true' : 'page') : a.removeAttribute('aria-current'); const c = k && n[k].length; $('span', a).innerHTML = (k ? k[0].toUpperCase() + k.slice(1) : 'All') + (k ? ' <i>' + c + '</i>' : ''); });
    if (!on1) { tell(''); return; }
    const p = P.get(CHOSEN.who), here = n[on].length, there = n[other].length, name = p && (p === READER ? 'you' : callName(p)), most = innerWidth > 600 ? 3 : 2;
    const none = 'No ' + on + (p ? ' with ' + esc(name) + (t || CHOSEN.fam || CHOSEN.kind ? ' match that' : ' yet') : v ? ' match “' + esc(v) + '”' : ' match that') + '.', rel1 = p && (p === READER ? 'you' : /^Your/.test(relates(p) || '') ? short1(relates(p)).replace(/^Y/, 'y') : esc(name)), full = !p || p === READER ? 'you' : esc(firstLast(p)) + (rel1 === esc(name) ? '' : ', ' + rel1), say = here ? count1(here, ...ONE[on]) + (p ? ' with ' + full : '') : none, page1 = p ? '<a class="btn" href="#/person/' + p.id + '">Open ' + (p === READER ? 'your' : esc(name) + '’s') + ' page</a>' : '', line = '<div class="tl2"><p>' + say + '</p>' + page1 + '</div>';
    const near = flat(used).trim(), titled = x => +!(t && flat(x.title).includes(' ' + near)); FOUND = !any ? [] : [...n.stories].sort((a, b) => titled(a) - titled(b) || (p ? +(about(a) !== p) - +(about(b) !== p) : 0) || far(about(a)) - far(about(b)));
    if (all) { together(n, ppl, where, w, hint, used, p, name, full, page1, titled); return; }
    const also = [ppl.length && count1(ppl.length, 'person', 'people'), where.length && count1(where.length, 'place')].filter(Boolean).join(' and ');
    const lost = !(here || there || p || also), more = (!here && also ? '<button type="button" class="btn" data-go="">See ' + also + '</button>' : '') + (any && there ? '<a class="btn" href="#/' + other + '">See ' + count1(there, ...ONE[other]) + (p && !t ? ' with ' + esc(name) : '') + '</a>' : '') + (here || !some || lost ? '' : '<button type="button" class="btn clr">Clear everything</button>');
    fl.innerHTML = hint +
      '<div class="res"></div>' + (lost ? tryThis(true, picked() > 0) : '') + (more ? '<p class="nx1">' + more + '</p>' : '');
    const res = $('.res', fl);
    if (on === 'records' && here) list(n.records, res, here1(), say, page1 + (whole && !p ? '<a class="btn" href="#/records">Browse by kind</a>' : ''), w);
    else if (on === 'records' || !here) res.innerHTML = line;
    else res.innerHTML = line + '<div class="rl">' + FOUND.map(c => found(c, w)).join('') + '</div>';
    tell(some ? (hint ? 'Nothing matches ' + v + '. Showing ' + used + ' instead. ' : '') + count1(n.stories.length, ...ONE.stories) + ' and ' + count1(n.records.length, ...ONE.records) + ' found' : ''); };
  /* Everything that was found, in four labelled parts. The switch, or "See all", shows one kind in full. */
  const together = (n, ppl, where, w, hint, used, p, name, full, page1, titled) => {
    const few = (l, k) => l.length <= k + 1 ? l : l.slice(0, k), recs = [...n.records].sort((a, b) => titled(a) - titled(b) || (a.year == null) - (b.year == null) || b.year - a.year), sum = FOUND.length + recs.length, wide = innerWidth > 600, lone = FOUND.length && recs.length && Math.min(FOUND.length, recs.length) < 2 && Math.max(FOUND.length, recs.length) > 3, beside = FOUND.length && recs.length && !lone, open = OPENED.has(used);
    const part = (k, l, most, draw, note) => l.length ? '<section class="fk"><h2>' + k[0].toUpperCase() + k.slice(1) + ' <i>' + l.length + '</i></h2><p>' + note + '</p><div class="rl">' + few(l, most).map(draw).join('') + '</div>' + (l.length > most + 1 ? '<a class="btn" data-go="' + k + '" href="#/' + k + '">See all ' + l.length + ' ' + k + '</a>' : '') + '</section>' : '';
    /* People and places in one slim line, with the rest behind a button */
    const some1 = open ? [ppl.slice(0, 60), where.slice(0, 60)] : [few(ppl, wide ? where.length ? 2 : 3 : 1), few(where, ppl.length ? 1 : 3)], names = some1[0].map(nameRow).concat(some1[1].map(spotRow)), left = ppl.length + where.length - names.length;
    fl.innerHTML = '<div class="res">' + hint + (p ? '<div class="nms me2">' + ini(p) + '<p>' + (sum ? p === READER ? 'You' : esc(short1(who(p)) === p.name ? listYears(p.years) : short1(who(p))) : 'No stories or records with ' + esc(name) + (used || CHOSEN.fam ? ' match that' : ' yet') + '.') + '</p>' + page1 + '</div>' : '') +
      (names.length ? '<div class="nms' + (open ? ' all5' : '') + '" role="group" aria-label="People and places">' + names.join('') + (left && !open ? '<button type="button" class="btn all4" aria-label="Show ' + left + ' more ' + [ppl.length && 'people', where.length && 'places'].filter(Boolean).join(' and ') + '">' + left + ' more</button>' : '') + '</div>' + (left && open ? '<p class="muted">The first 60 are shown. Type more of the name to narrow it down.</p>' : '') : '') +
      '<div class="duo1' + (beside ? '' : ' one') + '">' + part('stories', FOUND, beside ? Math.max(3, Math.min(4, recs.length + 1)) : 4, c => found(c, w), 'What happened in someone’s life') + part('records', recs, beside ? Math.max(3, Math.min(5, FOUND.length + 1)) : 6, a => row(a, w), 'Papers, such as letters and certificates') + '</div>' +
      (sum || p ? '' : names.length ? '<p class="muted">No stories or records ' + (used ? 'mention “' + esc(used) + '”' : 'match that') + '.</p>' : '<p>Nothing matches ' + (used ? '“' + esc(used) + '”' : 'that') + '.</p>') + (sum || names.length && !p ? '' : tryThis(!p, picked() > 0)) + '</div>';
    LISTED = recs; LISTAT = { hash: location.hash, key: here1() }; const b = $('.all4', fl); if (b) b.onclick = () => { const at = some1[0].length < ppl.length ? some1[0].length : names.length; OPENED.add(used); draw(); $$('.nms>.chip1', fl)[at]?.focus({ preventScroll: true }); };
    tell((hint ? 'Nothing matches ' + ASKED + '. Showing ' + used + ' instead. ' : '') + [[ppl, 'person', 'people'], [where, 'place', 'places'], [FOUND, ...ONE.stories], [recs, ...ONE.records]].filter(x => x[0].length).map(x => count1(x[0].length, x[1], x[2])).join(', ') + (sum || ppl.length || where.length ? ' found' : 'Nothing found')); };
  $('.fnd').onsubmit = e => { e.preventDefault(); q.blur(); }; $('.fnd .sh').onclick = () => { q.value = ''; BACK[here1()] = 0; draw(); q.focus(); }; q.oninput = () => { BACK[here1()] = 0; draw(); see(); };
  flt.onclick = () => { OPEN = !OPEN; picks.classList.toggle('open', OPEN); flt.setAttribute('aria-expanded', OPEN); };
  picks.onclick = e => { const x = e.target.closest('.px'); if (x) { const w = x.parentElement.dataset.w; set(w, '', { who: '#rw', fam: '#rf', kind: '#rk' }[w]); } else if (e.target.closest('#rw')) askWho($('#rw'), '', k => set('who', k, '#rw')); };
  /* Show stories and records together, or one of them in full. The other page's list is at its own address. */
  const only = k => { if (k === other) { cross(); return false; } CHOSEN.one = !!k; if (!k) CHOSEN.kind = ''; push(!k && whole ? '#/records/~all' : undefined); at = location.hash; draw(); return true; };
  if ($('.swap', main)) $('.swap', main).onclick = e => { const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || !(q.value.trim() || CHOSEN.who || CHOSEN.fam)) return; if (only(a.dataset.on)) { e.preventDefault(); scrollTo(0, 0); } };
  fl.onclick = e => { const a = e.target.closest('a'), who1 = e.target.closest('[data-one]'); const go = e.target.closest('[data-go]'); if (e.target.closest('.lnk0')) FINDER.open(); else if (go) { if (only(go.dataset.go)) { e.preventDefault(); scrollTo(0, 0); $('.swap [aria-current]', main)?.focus({ preventScroll: true }); } } else if (e.target.closest('.clr')) clear(); else if (who1) { scrollTo(0, 0); set('who', who1.dataset.one, '#rw'); } else if (a) { if (a.hash === '#/' + other) cross(); else { BACK[here1()] = scrollY; if (LISTAT) LISTAT.y = scrollY; } } };
  const v = KEEPQ ? ASKED : history.state?.q || ''; const start = { ...NONE, one: !!whole }; if (!KEEPQ) Object.assign(CHOSEN, start, history.state?.pick); KEEPQ = false; at = location.hash; AGAIN = () => { if (location.hash !== at || !q.isConnected) return; q.value = history.state?.q || ''; Object.assign(CHOSEN, start, history.state?.pick); draw(); }; if (whole) CHOSEN.kind = whole === 'all' ? '' : whole; else if (on === 'stories') CHOSEN.kind = ''; q.value = v; draw(); goingBack(fl.hidden ? on : here1());
}
function recordList(kind) {
  const all = F.artifacts, k = kind && decodeURIComponent(kind.slice(1));
  if (k === 'all' || KINDS.includes(k)) { main.innerHTML = '<div class="sr2">' + top() + bar('r') + '<div class="fl"></div></div>'; asking('records', k); return; }
  const pickd = nearby();
  main.innerHTML = '<div class="sr2">' + top() + bar('r') + '<div id="rest2">' + (pickd.length ? '<section class="pt"><h2>From your closest family</h2><div class="g4" data-list>' + pickd.map(sheet1).join('') + '</div></section>' : '') + '<section class="pt"><h2>' + (pickd.length ? 'Or choose a kind' : 'Choose a kind') + '</h2>' + kindsOf(new Set(pickd)) + '' + (OFF.has('research') ? '' : '<p class="nx1"><a class="btn" href="#/research">How sure are we of all this?</a></p>') + '</section></div><div class="fl" hidden></div></div>';
  asking('records');
}
let AGAIN = null, ASKED = '', KEEPQ = false, FOUND = []; // a search is still there when you come back from something it found

/* ---------- One story ---------- */
/* Go to a place and stay there. The browser may put back its own, older place a moment later, so for half a second that is undone, unless the reader moves first. */
const holdAt = y => { const stop = new AbortController(), o = { signal: stop.signal, passive: true }, put = () => { if (Math.abs(scrollY - y) > 2) scrollTo(0, y); }; requestAnimationFrame(() => { put(); history.scrollRestoration = 'auto'; }); addEventListener('scroll', put, o); for (const k of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'hashchange']) setTimeout(() => stop.signal.aborted || addEventListener(k, () => stop.abort(), o)); setTimeout(() => stop.abort(), 500); };
let WASAT = null; // where the reader was in a story when they followed a link out of it
const ems = () => innerWidth / parseFloat(getComputedStyle(document.documentElement).fontSize), wideOne = () => ems() > 68, roomy = () => innerWidth > 1000 && ems() > 40; // room for a record beside the story
function story(c) {
  markRead(c.id); const { at, rest } = lay(c), pics = (c.pics || []).slice(), i0 = Math.max(0, pics.findIndex(x => x[1] === c.shot)), f = pics[i0] && F.pictures[pics[i0][1]], hero = f && f.w / f.h > 1.15 ? pics.splice(i0, 1)[0] : null, a = about(c), l = inOrder().flatMap(p => p.l), nx = l[(l.indexOf(c) + 1) % l.length];
  // On a computer, papers and pictures stand in the margin. When the margin would run past its paragraph, a picture goes between the paragraphs instead, so nothing drifts from the words it belongs to.
  let said = 0, stood = 0; const beat = (t, n) => { const m = t.match(HOW), wide = wideOne(), papers = at[n].length ? '<div class="mg" role="group" aria-label="Records for this part">' + at[n].map(slip).join('') + '</div>' : ''; stood = Math.max(stood, said) + at[n].length * 100; said += Math.ceil(words(t).length / 78) * 32 + 24; let side = papers, under = '';
    for (const x of pics.filter(x => x[0] === n)) { const f = F.pictures[x[1]], tall = 336 * f.h / f.w + 60 + (f.title + f.text).length * .7; if (wide && stood + tall < said + 60) { side += '<div class="mp">' + fig(x[1], () => '336px') + '</div>'; stood += tall; } else { under += '<div class="mid2">' + fig(x[1], whole1(480)) + '</div>'; if (wide) said += Math.min(480, 672 * f.h / f.w) + 130; } }
    return (wide ? side : '') + (m ? '<section class="proof"><h2>' + m[1] + '</h2><p>' + rich(m[2]) + '</p></section>' : '<p>' + rich(t) + '</p>') + (wide ? '' : side) + under; };
  main.innerHTML = '<article class="st2' + (wideOne() ? ' wide2' : '') + '"><header><p class="crumbs"><a href="#/stories">' + (FOUND.includes(c) ? 'Back to your search' : 'All stories') + '</a></p><h1>' + esc(c.title) + '</h1><p class="dek">' + esc(c.dek) + '</p><p class="muted">' + (!a ? '' : a === READER ? 'About you · ' : 'About ' + (relates(a) ? esc(who(a).replace(/^Your/, 'your')) + ', ' : '') + link(a) + ' · ') + '<span class="nb">' + esc(c.when) + '</span>' + ' · ' + count1(mins(c), 'minute') + '</p></header>' + (hero ? '<div class="hero">' + fig(hero[1], heroW) + '</div>' : '') + '<div class="bts">' + c.paras.map(beat).join('') + '</div>' +
    (cast(c).length ? '<section class="pt"><h2>People in this story</h2>' + names(cast(c).map(k => P.get(k))) + '</section>' : '') + (rest.length ? '<section class="pt"><h2>' + (at.flat().length ? 'More records' : 'Records') + (c.docs?.length ? ' behind it' : ' about ' + esc(callName(a))) + '</h2><div class="g4 rst"></div></section>' : '') + (nx && nx !== c ? '<nav class="nx" aria-label="Next story">' + first1(nx, 'Read the next story') + '</nav>' : '') + '</article>';
  if (FOUND.includes(c)) $('.crumbs a', main).onclick = () => { KEEPQ = true; };
  const r = $('.rst', main); if (r) { opens(r, rest, 4, slip, 'records', 'r' + c.id); } shut(true);
  if (WASAT?.[0] === location.hash) { const y = WASAT[1]; WASAT = null; holdAt(y); } // the browser's own memory is of the narrower page, so leave() turned it off for this one
}

/* ---------- One record ---------- */
function told(a, inside) {
  const s = F.sources[a.src], ev = P.get(a.people[0])?.facts.find(f => f.src.includes(a.src) && MAPPED(f.place) && !OFF.has('places')), st = toldIn(a).slice(0, 2), h = inside ? 'h3' : 'h2';
  return { tells: '<section class="tel"><' + h + '>Why it matters</' + h + '><p>' + esc(a.analysis) + '</p></section>', side: '<section class="sid">' + (st.length && !inside ? '<h2>' + (st.length > 1 ? 'Stories it’s in' : 'The story it’s in') + '</h2><div class="rl one">' + st.map(c => '<a class="rr" href="#/stories/' + c.id + '">' + face(c, 120) + '<span class="sw"><b>' + esc(c.title) + '</b><small>' + count1(mins(c), 'minute') + '</small></span></a>').join('') + '</div>' : '') + '<' + h + '>Who’s on it</' + h + '>' + names(a.people.map(k => P.get(k))) + (ev && !inside ? '<a class="btn" href="#/places/@' + ev.place + '">Show on map</a>' : '') + '</section>', says: '<section class="say2"><' + h + '>What’s written on it</' + h + '>' + table(a.head, a.rows, (a.original ? 'heb' : '') + (a.head.length === 2 && /^(What it says|Transcript|Answer)$/.test(a.head[1]) ? ' quiet' : '')) + '<p class="muted">' + esc(s.cite) + (s.url ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">Open the source site</a>' : '') + '</p></section>' };
}
const scans1 = (a, w) => a.img ? '<div class="scans">' + a.img.map(([f, w1, h1], n) => '<a href="scans/' + f + '" target="_blank" data-n="' + n + '"' + (w1 / h1 > 2.6 ? ' class="long"' : '') + '><img ' + picture('scans', f, w1, h1, w, true) + ' width="' + w1 + '" height="' + h1 + '" alt="' + esc(a.title + (a.img.length > 1 ? ', page ' + (n + 1) : '')) + ': picture of the original. Open it to zoom in"' + ' style="aspect-ratio:' + w1 + '/' + h1 + '"' + '><span class="zm">' + LENS + '<span>Look closer</span></span></a>').join('') + '</div>' : '';
let held = false, zoomed = false, skip = false; // what Back should close first: the close look, then the paper
const zooms = (a, box) => $$('.scans a', box).forEach(x => x.onclick = e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); magnify(a, +x.dataset.n); history.pushState({ zoom: 1 }, ''); zoomed = true;
  $('.viewer').addEventListener('close', () => { if (zoomed) { zoomed = false; skip = true; history.back(); } x.focus({ preventScroll: true }); }); });
function record1(a) {
  const t = told(a), me = P.get(a.people[0]), l = F.artifacts.filter(x => x !== a && x.people.includes(a.people[0])).sort((x, y) => !!y.img - !!x.img || Math.abs((x.year || 0) - (a.year || 0)) - Math.abs((y.year || 0) - (a.year || 0))), i = LISTED.indexOf(a), step = (x, w) => x ? '<a class="turn ' + w.toLowerCase() + '" href="#/records/' + x.id + '"><span><small>' + w + ' in this list</small><b>' + esc(x.title) + '</b></span></a>' : '', tall = a.img && Math.max(...a.img.map(x => x[1] / x[2])) < 1.3;
  main.innerHTML = '<article class="r2 ' + (tall ? 'tall2' : a.img ? 'broad2' : 'typed2') + '"><header><p class="crumbs"><a href="' + (i >= 0 ? LISTAT.hash : '#/records') + '">' + (i >= 0 ? 'Back to the list' : 'All records') + '</a></p><h1>' + esc(a.title) + '</h1><p class="lede">' + esc([a.type, a.date, F.places[a.place]?.name || a.place].filter(Boolean).join(' · ')) + '</p>' + lead1(a) + '</header>' + scans1(a, tall ? () => '(min-width:900px) 560px, 100vw' : whole1(576)) + t.tells + t.side + t.says + '</article>' + (me && l.length ? '<section class="pt sr2"><h2>More about ' + esc(callName(me)) + '</h2><div class="g4 rst" data-list></div></section>' : '') + (i >= 0 && LISTED.length > 1 ? '<nav class="turns" aria-label="More in this list">' + step(LISTED[i - 1], 'Previous') + step(LISTED[i + 1], 'Next') + '</nav>' : '');
  if (i >= 0) $('.crumbs a').onclick = () => { BACK[LISTAT.key] = LISTAT.y; KEEPQ = true; };
  const r = $('.rst', main); if (r) opens(r, l, 4, sheet1, 'records', 'm' + a.id); zooms(a, main); shut(true);
}

/* ---------- A paper opened beside the story ---------- */
/* On a computer it takes the right half and the story moves over. On a phone it fills the screen. Back, Escape and the cross close it, and the story is where it was. */
let box = null, from = null;
function show1(a, el) {
  const t = told(a, true), y = el.getBoundingClientRect().top; box.innerHTML = '<div class="bh"><a class="btn" href="#/records/' + a.id + '">Open full page</a><button type="button" class="sh" aria-label="Close">' + X + '</button></div><div class="bb"><h2 id="bsh" tabindex="-1">' + esc(a.title) + '</h2><p class="muted">' + esc([a.type, a.date].filter(Boolean).join(' · ')) + '</p>' + lead1(a) + scans1(a, whole1(576)) + t.tells + t.side + t.says + '</div>';
  zooms(a, box); $('.sh', box).onclick = () => box.close(); $('.bh a', box).onclick = e => { e.preventDefault(); leave(e.target.hash); }; $$('.bb a[href^="#/"]', box).forEach(x => x.onclick = e => { e.preventDefault(); leave(x.hash); });
  from?.classList.remove('on'); from = el; el.classList.add('on'); if (box.open) return void $('#bsh').focus(); if (roomy()) { document.body.classList.add('aside2'); box.show(); scrollBy(0, el.getBoundingClientRect().top - y); } else box.showModal(); $('#bsh').focus({ preventScroll: true }); history.scrollRestoration = 'manual'; history.pushState({ paper: 1 }, ''); held = true;
}
/* A link inside the paper: step back to the story first, so that Back from the next page lands on the story once. */
function leave(to) { addEventListener('popstate', () => setTimeout(() => { WASAT = [location.hash, scrollY]; history.scrollRestoration = 'manual'; location.hash = to; history.scrollRestoration = 'auto'; }), { once: true }); box.close(); }
function shut(now) { if (box?.open) { if (now) held = false; box.close(); } }
/* Made the first time either page is opened: the build reads this file with no page to put it in. */
function ready() {
  if (box) return; box = document.createElement('dialog'); box.id = 'paper'; box.setAttribute('aria-labelledby', 'bsh'); document.body.append(box);
  box.addEventListener('close', () => { const y = from?.isConnected && from.getBoundingClientRect().top; document.body.classList.remove('aside2'); if (held) { held = false; history.back(); } if (from?.isConnected) { from.classList.remove('on'); if (y > -200 && y < innerHeight) scrollBy(0, from.getBoundingClientRect().top - y); from.focus({ preventScroll: true }); } from = null; relay(); });
  /* A link in the page or the menu, with a record open beside the story: close the record first, so Back needs one press. */
  document.addEventListener('click', e => { const a = box.open && held && e.target.closest('a[href^="#/"]'); if (!a || box.contains(a) || a.dataset.paper || e.metaKey || e.ctrlKey || e.shiftKey || a.hash === location.hash) return; e.preventDefault(); e.stopPropagation(); a.onclick?.(e); leave(a.hash); }, true);
  /* Moving on from a list to anything but what's on it forgets the list. Either page can list both. */
  addEventListener('hashchange', () => { if (!/^#\/(records|stories$)/.test(location.hash)) LISTED = []; if (!/^#\/(stories|records($|\/~))/.test(location.hash)) FOUND = []; if (/^#\/(stories|records)?$/.test(location.hash)) WASAT = null; });
  addEventListener('popstate', () => { if (skip) { skip = false; return; } if (zoomed) { zoomed = false; $('.viewer')?.close(); return; } if (held) { held = false; box.close(); } if (!box.open && WASAT?.[0] !== location.hash) history.scrollRestoration = 'auto'; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && box.open && !$('.viewer[open]')) box.close(); });
  main.addEventListener('click', e => { const o = e.target.closest('[data-paper]'); if (!o || e.metaKey || e.ctrlKey) return; e.preventDefault(); show1(F.artifacts.find(a => a.id === o.dataset.paper), o); });
  main.addEventListener('click', e => { if (location.hash.startsWith('#/stories/') && e.target.closest('a[href^="#/"]')) WASAT = [location.hash, scrollY]; });
  addEventListener('popstate', () => AGAIN?.());
  // A turned tablet or a resized window can need the other layout. A record that no longer fits beside the story closes.
  let turning = 0; addEventListener('resize', () => { clearTimeout(turning); turning = setTimeout(() => { if (box.open && !$('.viewer') && roomy() === box.matches(':modal')) box.close(); else relay(); }, 150); });
}
function relay() { const st = $('.st2', main), c = st && F.chapters.find(x => location.hash === '#/stories/' + x.id); if (c && !box.open && st.classList.contains('wide2') !== wideOne()) { const y = scrollY / document.documentElement.scrollHeight; WASAT = null; story(c); scrollTo(0, y * document.documentElement.scrollHeight); } }

/* The first pictures of Records and Stories, which are fetched before anyone asks for them. */
const coming = () => { const near = OFF.has('records') ? '' : nearby().map(sheet1).join(''); if (OFF.has('stories')) return [near, '']; const l = inOrder(), [go, say] = PICKED ||= goOn(l.flatMap(p => p.l)); return [near, first1(go, say) + l.map(p => { const x = p.l.filter(c => c !== go); return x.slice(0, x.length < 5 ? 4 : 3).map(c => card(c)).join(''); }).join('')]; };

const stories = id => { ready(); const c = F.chapters.find(x => x.id === id); c ? story(c) : storyList(); };
const records = id => { ready(); const a = F.artifacts.find(x => x.id === id); a ? record1(a) : recordList(id?.startsWith('~') ? id : ''); };
/* The same matching for any other search. Each part comes back closest first, as [score, item]: 2 when a name or title matches, 1 when only its words do. */
const seek = v => { const w = asked(v).map(stem), t = hit(v), by = (l, name) => l.map(x => [t(flat(name(x))) ? 2 : 1, x]).sort((a, b) => b[0] - a[0]), kin = w.every(isKin), told = !!F.chapters && !!F.log; if (!w.length) return { people: [], places: [], stories: [], records: [], lives: [] };
  /* "Mum" is the reader's own mother before anyone else's, and "cousin" a first cousin before a second. */
  const near = p => (/^Your/.test(who(p)) ? 0 : 100) + who(p).length, people = by(folk(t), kin ? who : namesOf); if (kin) people.sort((a, b) => b[0] - a[0] || near(a[1]) - near(b[1]));
  const seen = new Set(people.map(x => x[1]));
  return { people, places: by(spots(t), k => town(k)), stories: told ? by(fits('stories', t, 'all').sort((a, b) => far(about(a)) - far(about(b))), c => c.title) : [], records: told ? by(fits('records', t, 'all').sort((a, b) => (a.year == null) - (b.year == null) || b.year - a.year), a => a.title) : [],
    lives: told && !kin ? F.people.filter(p => !seen.has(p) && t(lifeOf(p))).sort((a, b) => far(a) - far(b)) : [] }; };
/* For the Search window: what made a story or a record come up, when its title doesn't already say. */
const why = (x, v) => { const w = asked(v).map(stem), tale = !!x.paras, p = tale ? about(x) : onIt(x), top = [x.title, tale ? x.when : x.type + ' ' + x.date].join(' '); if (shows(top, w)) return ''; if (p && shows(top + ' ' + who(p), w)) return esc(short1(who(p))) + (tale ? DOT + esc(x.dek) : ''); return tale ? quoted(x, w) : because(x, w).replace(/^<span[^>]*>|<\/span>$/g, ''); };
/* The words typed that say who someone is, and the ones that don't: "uncle" and "joseph". */
const sorted1 = v => { const w = asked(v); return [w.filter(x => isKin(stem(x))), w.filter(x => !isKin(stem(x)))]; };
return { stories, records, coming, seek, why, asked, flat, sorted1 };
})();
