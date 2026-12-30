'use strict';
/* Page shell: the menu, the panel, the filters, "Play the years" and the address bar. */
const PREVIEW = F.people.filter(p => p.alive).length > 1; // the site can be looked at as any living person in the family
const box = $('#chart'), panel = $('#panel'), body = $('#panel-body'), foot = $('#foot');
let view = null, api = null, wasOn = null;
const phone = () => innerWidth <= 900;

/* ---------- Panel ---------- */
function show(html, label) { wasOn = wasOn || document.activeElement; body.innerHTML = html; panel.hidden = false; panel.setAttribute('aria-label', label); body.scrollTop = 0; document.body.classList.add('paneled'); panel.focus({ preventScroll: true }); }
/* Once the chart has come to rest, the panel lists only the relatives it does not name. */
function leftOut(p) {
  const list = $('#kinfolk', body); if (!list || location.hash.split('/')[2] !== p.id) return; const named = new Set($$('.nm[data-p]', box).map(t => t.dataset.p)); let n = 0;
  $$('li', list).forEach(li => { li.hidden = named.has($('a', li).hash.split('/')[2]); if (!li.hidden) n++; }); list.hidden = !n;
}
function hide() { if (panel.hidden) return; panel.hidden = true; document.body.classList.remove('paneled'); api?.focus(null); api?.clear?.(); if (wasOn?.isConnected) wasOn.focus({ preventScroll: true }); wasOn = null; }
const shut = () => { const [, v, id] = location.hash.split('/'); if (CHARTS[v] && id && id !== 'everywhere') location.hash = '#/' + v + (v === 'places' && id[0] === '@' ? '/everywhere' : ''); else hide(); };
$('#panel-x').onclick = shut;
body.addEventListener('click', e => { const b = e.target.closest('.rest1'); if (!b) return; const l = b.parentElement.previousElementSibling, more = $$('li[hidden]', l); more.forEach(x => x.hidden = false); b.parentElement.remove(); $('a', more[0]).focus({ preventScroll: true }); }); // "See all" under a list of people
addEventListener('click', e => { if (!phone() && foot.classList.contains('open') && !e.target.closest('#opts,#opt') && e.target.isConnected) foot.close(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !phone() && foot.classList.contains('open')) { foot.close(); $('#opt').focus(); return; } if (e.key === 'Escape' && (timer || !$(':popover-open') && !$('dialog[open]') && api?.quit?.())) return stop(); if (e.key === 'Escape' && !$(':popover-open') && !$('dialog[open]')) { if (!panel.hidden) shut(); else if (BESIDE.on) BESIDE.close(); } if (e.key === '/' && !$('dialog[open]') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); search(); } });
const search = () => FINDER.open();
$('#find').onclick = search;
/* Behind your initial: your page, and the few things that are about you and not about the family. */
$('#me').textContent = callName(READER)[0]; $('#me').setAttribute('aria-label', READER.name + ': your page and settings');
$('#memenu').innerHTML = '<a class="mine" href="#/person/' + READER.id + '"><i aria-hidden="true">' + esc(callName(READER)[0]) + '</i><span><b>' + esc(READER.name) + '</b><small>See your page</small></span></a><hr>' + (OFF.has('research') ? '' : '<a href="#/research">' + SURE + '</a>') + (PREVIEW ? '<button type="button" id="seeas">See it as someone else</button>' : '');
$('#memenu').addEventListener('click', e => { if (e.target.closest('a,button')) $('#memenu').hidePopover(); });
if (PREVIEW) $('#seeas').onclick = () => seeAs();
/* Look at the site as any living relative would see it. */
function seeAs() { show('<h2 class="ttl">See it as someone else</h2><p class="lede">Shows the site as each person would see it, with everyone described by what they are to them.</p><ul class="menu1">' + F.people.filter(p => p.alive).map(p => '<li><a href="' + address(null, p) + '#/family"' + (p === READER ? ' aria-current="true"' : '') + '>' + esc(p.short || p.name) + (p === READER ? '<small>You’re seeing it as them now</small>' : '') + '</a></li>').join('') + '</ul>', 'See it as someone else'); }
if (AWAY_FROM_HOME) { const a = $('#back'); a.hidden = false; a.href = address(null) + '#/family'; document.body.classList.add('away'); }
/* With large text on a phone, the charts are behind one button beside Search, so the chart gets the room. */
const views = on => { $('#views').classList.toggle('open', on); $('#vbtn')?.setAttribute('aria-expanded', on); };
$('#views').addEventListener('click', e => views(!!e.target.closest('#vbtn') && !$('#views').classList.contains('open')));
addEventListener('pointerdown', e => { if (!$('#views').contains(e.target)) views(false); }); $('#views').addEventListener('focusout', e => { if (e.relatedTarget && !$('#views').contains(e.relatedTarget)) views(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#views').classList.contains('open')) { e.stopPropagation(); views(false); $('#vbtn').focus(); } }, true);
$('.brand').onclick = () => { if (!S.year) return; S.year = null; if (CHARTS[view]) mount(); };

/* A tap on any label, such as "Strong", says what it means. */
const tip = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tip', hidden: true })); tip.setAttribute('role', 'status');
addEventListener('click', e => { const b = e.target.closest('.badge'); if (!b || b.closest('a')) { if (!e.target.closest('#tip')) tip.hidden = true; return; }
  const r = b.getBoundingClientRect(); tip.innerHTML = '<b>' + b.textContent + ':</b> ' + MEANS[b.textContent] + '. <a href="#/research">More</a>'; tip.hidden = false; tip.style.left = Math.max(8, Math.min(r.left, innerWidth - tip.offsetWidth - 8)) + 'px'; tip.style.top = (r.bottom + tip.offsetHeight + 12 > innerHeight ? r.top - tip.offsetHeight - 6 : r.bottom + 6) + 'px'; });
addEventListener('scroll', () => { tip.hidden = true; }, true); addEventListener('hashchange', () => { tip.hidden = true; });

/* ---------- Charts ---------- */
let asking = null; // the person someone is being compared with, while the reader chooses a second one
const openPerson = id => { const h = '#/' + view + '/' + (asking && asking !== id ? asking + '/' : '') + id + (BESIDE.on ? '/page' : ''); if (location.hash === h) route(); else location.hash = h; };
const openPlace = k => { show(placePanel(k), town(k)); panel.classList.add('half'); };
function mount() {
  stop(); api?.leave?.();
  // The first chart was drawn by the page itself, controls included, so it is only taken over.
  const ready = EARLY && view === 'family' && S.all && S.maybe === MAYBE0 && !S.group && !beside(); if (!ready) foot.innerHTML = footHtml(view);
  const opened = on => { foot.classList.toggle('open', on); $('#opt').setAttribute('aria-expanded', on); $('#opt .ph').textContent = on ? 'Close' : 'Options'; }; opened(foot.classList.contains('open')); $('#opt').onclick = () => { opened(!foot.classList.contains('open')); if (phone()) api.draw?.(); }; foot.close = () => opened(false);
  (foot.watch ||= new ResizeObserver(() => { const st = document.documentElement.style; st.setProperty('--under', (phone() ? foot.offsetHeight : 0) + 'px'); st.setProperty('--top', $('.top').offsetHeight + 'px'); st.setProperty('--zoomw', $('#zoom').offsetWidth + 'px'); })).observe(foot); foot.watch.observe($('.top')); foot.watch.observe($('#zoom')); // on a phone the zoom buttons sit just above the controls; on a wider screen the controls float beside them
  if (ready) { api = EARLY; api.pick = openPerson; } else { $('#zoom .fit').textContent = ['tree', 'fan'].includes(view) ? (ROOT === READER ? 'Back to you' : 'Back to ' + YOU) : 'Show all'; api = CHARTS[view](box, openPerson); } // after the controls, so the drawing knows how much room is left
  EARLY = null;
  $$('[data-all]', foot).forEach(b => b.onclick = () => { S.all = !!b.dataset.all; remount(); });
  $('#grp')?.addEventListener('pick', e => { setGroup(e.detail || null); remount(); $('#grp').focus({ preventScroll: true }); });
  if ($('#mb')) $('#mb').onchange = e => { S.maybe = e.target.checked; remount(); $('#mb').focus(); };
  $$('.clr', foot).forEach(b => b.onclick = () => { setGroup(null); remount(); });
  if ($('#go')) { $('#go').onclick = () => timer ? stop() : play(); $('#yrs').oninput = e => { stop(); year(+e.target.value); }; $('#ally').onclick = () => { stop(); year(NOW); rolling(false); $('#go').focus(); }; $('#yr').onclick = () => { if (!phone() && !$('.play').classList.contains('on')) $('#go').click(); }; if (S.year) { rolling(true); year(S.year); } } else S.year = null;
}
const remount = keep => { keep ? again() : mount(); const [, , id] = location.hash.split('/'); if (id && (!panel.hidden || BESIDE.on) && P.has(id)) route(); };
/* Lays the chart out again. When only its room has changed, Rings and Tree stay where they were: the left edge has not moved. */
function again(before = box.clientWidth) { const at = ['family', 'tree'].includes(view) && api?.look?.(); mount(); if (at) api.sit(at.c[0] - (before - box.clientWidth) / 2 * at.u, at.c[1], at.u); }
$$('#zoom button').forEach(b => b.onclick = () => b.dataset.z ? api.zoom(+b.dataset.z) : api.reset());

/* ---------- How two people are related ---------- */
function compare(p) {
  if (!api.trace) { location.hash = '#/family/' + p.id + '/with'; return; }
  api.focus(p.id); asking = p.id;
  const list = q => { const words = plain(q).split(/[^a-z0-9]+/).filter(Boolean), l = words.length ? matches(words) : [ROOT, ...F.people.filter(x => role(x) && gen(x) < 4 && role(x) !== 'spouse')]; return [...new Set(l)].filter(x => x !== p).slice(0, 30); };
  const rows = q => { const l = list(q); return l.length ? '<div class="side"><ul>' + l.map(x => '<li>' + dot(hue(x)) + '<a href="#/' + view + '/' + p.id + '/' + x.id + '">' + esc(x.name) + '</a><small>' + esc(listYears(x.years)) + '</small></li>').join('') + '</ul></div>' : '<p>No one matches that.</p>'; };
  show('<h2 class="ttl">How is ' + esc(p.name) + ' related to…</h2><p class="lede">Choose someone below' + (phone() ? '' : ', or click anyone on the chart') + '.</p><input id="q2" type="search" autocomplete="off" placeholder="Name" aria-label="Find the second person"><div id="res2" aria-live="polite">' + rows('') + '</div>', 'Choose a second person');
  $('#q2').oninput = e => { $('#res2').innerHTML = rows(e.target.value); }; $('#q2').onkeydown = e => { if (e.key === 'Enter') $('#res2 a')?.click(); }; if (!phone()) $('#q2').focus({ preventScroll: true });
}
function joined(a, b) {
  if (!api.trace) { location.hash = '#/family/' + a.id + '/' + b.id; return; }
  const k = kin(a, b); if (k && k.steps.some(s => [s.a, s.b].some(x => !shown(x)))) { S.all = true; S.maybe = S.maybe || k.steps.some(s => role(s.b) === 'possible' || role(s.a) === 'possible'); mount(); }
  show(kinPanel(a, b, k), 'How two people are related'); panel.classList.add('half'); if (k) api.trace(a, k.steps); else api.focus(a.id);
}

/* ---------- Play the years ---------- */
let timer = 0;
const rolling = on => $('.play')?.classList.toggle('on', on); // on a wider screen the slider only shows once it is asked for
function year(y) { S.year = y >= NOW ? null : y; $('#yrs').value = y; $('#yr').textContent = S.year ? y : 'Play the years'; $('#ally').hidden = !S.year; const alive = S.year ? count1(F.people.filter(p => { const l = LIFE.get(p.id); return shown(p) && l && l.a <= y && l.b >= y; }).length, 'person', 'people') + ' alive' : ''; $('#live').textContent = alive; $('#n').textContent = alive || count1(count(), 'person', 'people'); api.year?.(); }
function play() { rolling(true); let y = S.year || FIRST, last = performance.now(); const speed = (NOW - FIRST) / 24000; $('#go').innerHTML = PAUSE; $('#go').setAttribute('aria-label', 'Pause');
  const tick = t => { y += Math.max(0, t - last) * speed; last = t; if (y >= NOW) { year(NOW); stop(); rolling(false); return; } if (Math.floor(y) !== S.year) year(Math.floor(y)); timer = requestAnimationFrame(tick); }; timer = requestAnimationFrame(tick); }
function stop() { cancelAnimationFrame(timer); timer = 0; const g = $('#go'); if (g) { g.innerHTML = PLAY; g.setAttribute('aria-label', 'Play the years'); } }

/* ---------- Address bar ---------- */
/* The stories, records and map borders are fetched after the family, one after the other, so a slow connection brings what is needed first. */
const SITE = $('.brand').textContent; // the site's name is written once, in the page's header
const FETCHED = new Map(), fetched = f => { if (!FETCHED.has(f)) FETCHED.set(f, new Promise(done => { const s = document.createElement('script'); s.src = f; s.onload = s.onerror = done; document.head.append(s); })); return FETCHED.get(f); };
let waiting = null, menus = $('#nav').firstElementChild ? 'family' : ''; // the page starts with the Family menu in place, unless someone else is reading
function arrived() { reword(); waiting?.(); const x = $('#extras', body); if (F.chapters) TEXTS.clear(); FINDER.again(); if (F.chapters && x && !x.innerHTML) x.innerHTML = extras(P.get(x.dataset.p)); }
// Pictures still on their way for the page being left would hold up the next page's.
const drop = () => $$('img', main).forEach(i => { if (!i.complete) { i.removeAttribute('srcset'); i.removeAttribute('src'); } });
/* The chart picks out one person and their close family. */
const follow = p => { if (api.trace) return api.trace(p, closeFamily(p).map(([b, word]) => ({ a: p, b, word, conf: word.startsWith('possible') ? 'Possible' : b.asKin || b.link })), () => api?.settled?.()); return api.focus(p.id); };
const OLD = { map: 'places', lives: 'time', documents: 'records' };
function route(e) {
  let [, v, id, id2, part] = location.hash.split('/'); v = OLD[v] || v; if (CHARTS[v] && !OFF.has(v) && id2 === 'page' && (!P.has(id) || v === 'places' || !BESIDE.can())) { history.replaceState(P.has(id) && v !== 'places' ? { ...history.state, beside: v } : history.state, '', '#/person/' + id + (part ? '/' + part : '')); return route(e); } asking = null; panel.classList.remove('half'); if ((!CHARTS[v] && !PAGES[v]) || OFF.has(v)) v = 'family';
  // Stories, records and the map arrive just after the family does. A page that needs them waits for them.
  if (v === 'places' ? !window.OUTLINES || !F.log : (!CHARTS[v] || id2 === 'page') && !F.log) { waiting = () => route(e); if (v === 'places') { fetched('more.js'); fetched('map.js'); } return; } waiting = null; pouring = null; if (id2 !== 'page' || BESIDE.on !== id) drop(); // a page that stays open keeps its pictures
  const bars = navHtml(v), tabbed = $('#views').contains(document.activeElement); for (const k in bars) if (menus !== v) $('#' + k).innerHTML = bars[k]; menus = v; if (tabbed && document.activeElement === document.body) $('#views [aria-current]')?.focus({ preventScroll: true }); views(false); requestAnimationFrame(() => { const here = $('#views [aria-current]'), row = here?.parentElement; if (row) row.scrollLeft = here.offsetLeft - row.offsetLeft - 60; }); // large words make this row slide
  const isChart = !!CHARTS[v]; document.body.classList.toggle('charting', isChart); isChart ? box.setAttribute('role', 'main') : box.removeAttribute('role'); document.body.dataset.view = v;
  const paged = isChart && id2 === 'page', room = box.clientWidth, turned = BESIDE.set(paged && id); if (paged) { box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Chart'); } else box.removeAttribute('aria-label'); // the page is then the main part
  if (isChart) {
    if (!paged) main.innerHTML = ''; if (view !== v || v === 'places' && MAP.everywhere() !== !!api.wide) { view = v; if (!phone()) foot.classList.remove('open'); mount(); } else if (turned) v === 'tree' && !paged ? mount() : again(room); // a closed page gives the tree back whole
    if (id?.startsWith('@') && MAPPED(id.slice(1))) { openPlace(id.slice(1)); api.showPlace?.(id.slice(1)); }
    else if (P.has(id)) { const p = P.get(id); const q = P.get(id2), hidden = x => x && !allowed(x); if (hidden(p) || hidden(q)) { const both = [p, q].filter(Boolean); setGroup(null); S.all = S.all || both.some(x => ['sibling', 'cousin', 'child', 'spouse'].includes(role(x))); S.maybe = S.maybe || both.some(x => role(x) === 'possible'); mount(); }
      if (paged) { panel.hidden = true; document.body.classList.remove('paneled'); wasOn = null; const marked = follow(p); BESIDE.fill(id, part, !!e); BESIDE.note(p, marked && P.get(marked)); } else if (id2 === 'with') compare(p); else if (q && q !== p) joined(p, q); else { const drawn = !!api.trace && !phone(); show(personPanel(p, drawn), p.name); panel.classList.toggle('half', !!api.trace); if (drawn) api.settled = () => leftOut(p); follow(p); } }
    else { hide(); if (turned) { api.focus(null); api.clear?.(); BESIDE.land(); } }
    document.title = (P.get(id)?.name || BLURB[v][0]) + ' | ' + SITE;
  } else {
    stop(); api?.leave?.(); view = v; api = EARLY = null; box.innerHTML = ''; foot.innerHTML = ''; panel.hidden = true; document.body.classList.remove('paneled'); wasOn = null;
    PAGES[v](id); document.title = $('h1', main).textContent + ' | ' + SITE; scrollTo(0, 0); if (e) main.focus({ preventScroll: true });
    if (id2) $('#' + CSS.escape(id2), main)?.scrollIntoView();
  }
}
$('#skip').onclick = e => { e.preventDefault(); (CHARTS[view] && !BESIDE.on ? $('.art') : main).focus(); };
/* A window made narrow for a moment gets its two halves back when it is wide again. */
addEventListener('resize', () => { const v = history.state?.beside, [, k, id, part] = location.hash.split('/'); if (v && k === 'person' && BESIDE.can()) { history.replaceState({ ...history.state, beside: null }, '', '#/' + v + '/' + id + '/page' + (part ? '/' + part : '')); route(); } });
let size = innerWidth, resizing = 0; addEventListener('resize', () => { if (Math.abs(innerWidth - size) < 2 && phone()) return; size = innerWidth; clearTimeout(resizing); resizing = setTimeout(() => CHARTS[view] && remount(), 150); });
addEventListener('hashchange', route); route();
TAPPED?.isConnected && TAPPED.click(); TAPPED = null; READY = true;

/* ---------- Getting ahead ---------- */
/* While nothing else is happening, the other charts are worked out and the first pictures of Records and Stories are fetched, so they are there when someone opens them. */
function ahead() {
  // Never while someone is using the page: each step waits for a second without a touch, key or wheel.
  let used = 0; for (const e of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'hashchange']) addEventListener(e, () => { used = performance.now(); }, { capture: true, passive: true });
  // Draws a chart out of sight, in the room it will have under its own controls, and keeps the picture.
  const make = kind => { if (!CHARTS[view] || view === kind || S.year || (navigator.deviceMemory || 4) < 2 || foot.contains(document.activeElement)) return;
    const own = [...foot.childNodes]; foot.innerHTML = footHtml(kind); document.body.dataset.view = kind; const b = box.getBoundingClientRect(); foot.replaceChildren(...own); document.body.dataset.view = view; if (b.height < 100) return;
    const room = document.body.appendChild(document.createElement('div')); room.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;width:' + b.width + 'px;height:' + b.height + 'px'; room.inert = true;
    CHARTS[kind](room, () => {}).sheets.forEach((s, i) => { const { u, x0, y0 } = s.at || {}; if (u) READYMADE.set(kind + i, { key: madeKey(), el: s.el, u, x0, y0 }); }); room.remove(); };
  // Three pictures at a time, and none while the page still waits for its own.
  const pics = () => { if (navigator.connection?.saveData) return; const n = innerWidth > 900 ? 1 : .4, of = coming().map((h, i) => [...h.matchAll(/ src="([^"]+)"(?: srcset="([^"]+)" sizes="([^"]+)")?/g)].slice(0, Math.round((i ? 14 : 28) * n))), l = [...of.map(a => a.slice(0, 6)), ...of.map(a => a.slice(6))].flat(); // the first screen of each page comes before the rest of any
    const busy = () => timer || performance.now() - used < 1000 || $$('img', main).some(i => !i.complete && i.getBoundingClientRect().top < innerHeight), lane = async () => { for (let m; m = l.shift();) { while (busy()) await new Promise(r => setTimeout(r, 300)); const i = new Image(); i.fetchPriority = 'low'; if (m[2]) { i.sizes = m[3]; i.srcset = m[2]; } i.src = m[1]; await i.decode().catch(() => {}); if (!i.getAttribute('src')) l.push(m); } }; lane(); lane(); lane(); };
  const work = function* () { api?.whole?.(); yield; if (window.OUTLINES) for (const k of [0, 1]) { globe.warm(k); yield; } pics(); yield; make('time'); yield; if (!TEXTS.size) for (const p of F.people) { textOf(p); yield; } };
  const w = work(); let now;
  const next = left => { now = left; if (timer || performance.now() - used < 1000) { setTimeout(() => whenIdle(next), 500); return; } try { do if (w.next().done) return; while (left.timeRemaining() > 4); } catch (e) { console.error(e); return; } whenIdle(next); }; whenIdle(next);
}
fetched('more.js').then(() => fetched('map.js')).then(ahead);
