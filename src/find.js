'use strict';
/* Search: one window in the middle, opened by the Search button, "/" or ⌘K. It finds people, places, stories, records and pages. The people it opens are remembered on this device only. */
(() => {
  const el = id => document.getElementById(id), SAVED = 'family-recent-1', mac = /Mac|iP/.test(navigator.platform), $$ = s => [...box.querySelectorAll(s)];
  let recent = []; try { recent = JSON.parse(localStorage.getItem(SAVED)) || []; } catch {}
  const box = document.createElement('dialog'); box.id = 'pal'; box.setAttribute('aria-label', 'Search');
  box.innerHTML = '<div class="p-top"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12M13.500 13.500 17 17"/></svg><input id="pq" type="search" role="combobox" aria-expanded="true" aria-controls="pres" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="People, places and stories" aria-label="Search people, places and stories"><button type="button" id="pshut" aria-label="Close search"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button></div><div id="pres" role="listbox" aria-label="Results"></div><p class="sr" id="pn" role="status"></p><p class="p-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> Move</span><span><kbd>↵</kbd> Open</span><span><kbd>esc</kbd> Close</span></p>';
  document.body.append(box); const q = el('pq'), res = el('pres'); let at = 0, all = false;
  const ICONS = { page: 'M5 4h10v12H5zM8 8h4M8 11h4', town: 'M10 17.500s5-5 5-9a5 5 0 0 0-10 0c0 4 5 9 5 9zM10 10a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3', story: 'M10 5.500C8 4 5.500 4 3.500 4.500v11C5.500 15 8 15 10 16.500c2-1.500 4.500-1.500 6.500-1v-11C14.500 4 12 4 10 5.500zM10 5.500v11', record: 'M6 3h5.500L15 6.500V17H6zM11.500 3v3.500H15' };
  const pic = k => '<i aria-hidden="true"><svg viewBox="0 0 20 20"><path d="' + ICONS[k] + '"/></svg></i>';
  const row = (href, lead, name, sub, more = '') => '<a role="option" tabindex="-1" aria-selected="false" href="' + href + '"' + more + '>' + lead + '<b>' + esc(name) + '</b><small>' + esc(sub || '') + '</small></a>';
  const human = p => row('#/person/' + p.id, '<i class="who" aria-hidden="true" style="--c:var(--d-' + tone(p.line) + ')">' + esc(callName(p)[0]) + '</i>', p.name, [relates(p), p.alive ? '' : listYears(p.years)].filter(Boolean).join(' · '), ' data-p="' + p.id + '"');
  const part = (title, l) => l.length ? '<div role="group" aria-label="' + title + '"><h3 aria-hidden="true">' + title + '</h3>' + l.join('') + '</div>' : '';
  const pages = () => [['#/family', 'Rings', 'The whole family around you'], ['#/tree', 'Tree', 'Parents, grandparents and further back'], ['#/fan', 'Fan chart', 'Your ancestors in a half circle'], ['#/time', 'Lifelines', 'Who was alive at the same time'], ['#/stories', 'Stories', ''], ['#/records', 'Records', ''], ['#/places', 'Places', 'A map of where the family lived', 'map'], ['#/person/' + READER.id, 'Your page', '', 'my me profile'], ['#/research', SURE, KEEPING ? 'What to look for next' : 'What the labels mean', 'research sure confirmed strong possible'], ['#/pictures', 'Pictures', '', 'photos photographs'], ['#/people', 'Everyone as a list', '']].filter(x => !OFF.has(x[0].slice(2)) && (x[0] !== '#/pictures' || Object.keys(F.pictures).length));
  function draw() {
    const words = plain(q.value).split(/[^a-z0-9]+/).filter(Boolean), has = t => { const p = plain(t).split(/[^a-z0-9]+/); return words.every(w => p.some(x => x.startsWith(w))); }; let h = '', n = 0;
    if (!words.length) {
      const close = closeFamily(READER).map(x => x[0]).filter(p => p !== READER), l = recent.map(id => P.get(id)).filter(Boolean);
      h = part(l.length ? 'Recent' : 'Your close family', (l.length ? l : close).slice(0, 5).map(human)) + part('Go to', pages().filter(x => ['#/stories', '#/records', '#/places', '#/people'].includes(x[0])).map(x => row(x[0], pic('page'), x[1], x[2])));
    } else {
      let [l, r] = matches(words), hint = ''; const spots = OFF.has('places') ? [] : Object.keys(F.places).filter(k => MAPPED(k) && has(place(k)) && F.people.some(p => PLACED.get(p.id).includes(k)));
      const tales = (F.chapters || []).filter(c => has(c.title + ' ' + (c.dek || ''))), to = pages().filter(x => has(x[1] + ' ' + (x[3] || '')));
      if (!l.length && !r.length && !spots.length && !tales.length && !to.length) { const near = words.map(closest); if (near.join() !== words.join()) { [l, r] = matches(near); if (l.length) hint = '<p class="p-say">Nothing matches that spelling. Showing <b>' + near.map(w => esc(w[0].toUpperCase() + w.slice(1))).join(' ') + '</b> instead.</p>'; } }
      n = l.length + r.length + spots.length + tales.length + to.length; const cap = all ? 60 : 6;
      /* A town typed by name comes first. Otherwise people do */
      const folk = part('People', l.slice(0, cap).map(x => human(x[1]))) + (l.length > cap && !all ? '<button type="button" class="p-more" tabindex="-1">Show all ' + l.length + ' people</button>' : l.length > cap ? '<p class="p-say">The first ' + cap + ' are shown. Type more to narrow it down.</p>' : ''), map = part('Places', spots.slice(0, 4).map(k => row('#/places/@' + k, pic('town'), town(k), place(k).split(', ').slice(1).join(', '))));
      /* A page typed by name, then the family. Someone whose own name matches still comes before a page */
      const named = l.length && l[0][0] > 1, go = part('Pages', to.map(x => row(x[0], pic('page'), x[1], x[2])));
      h = hint + (named ? '' : go) + (named ? folk + map : map + folk) + part('Stories', tales.slice(0, 4).map(c => row('#/stories/' + c.id, pic('story'), c.title, c.when))) + part('Records', r.slice(0, 5).map(a => row('#/records/' + a.id, pic('record'), a.title, [a.type, a.date].filter(Boolean).join(', ')))) + (named ? go : '');
      if (!n && !hint) h = '<p class="p-say">Nothing matches that. Try just a first name, a surname or a town.</p>' + part('Go to', [row('#/people', pic('page'), 'Everyone as a list', '')]);
    }
    res.innerHTML = h; res.scrollTop = 0; $$('[role=option]').forEach((o, i) => { o.id = 'po' + i; }); at = 0; mark(); el('pn').textContent = words.length ? count1(n, 'result') : '';
  }
  function mark(show) { const l = $$('[role=option]'); l.forEach((o, i) => o.setAttribute('aria-selected', i === at)); if (l[at]) { q.setAttribute('aria-activedescendant', l[at].id); if (show) l[at].scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant'); }
  const open = () => { if (box.open) return; el('memenu')?.hidePopover(); all = false; q.value = ''; draw(); box.showModal(); q.focus(); };
  q.oninput = () => { all = false; draw(); };
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return box.close(); } const n = $$('[role=option]').length, to = { ArrowDown: (at + 1) % n, ArrowUp: (at + n - 1) % n }[e.key]; if (to !== undefined && n) { e.preventDefault(); at = to; mark(true); } if (e.key === 'Enter' && !e.isComposing && e.target === q) { e.preventDefault(); $$('[role=option]')[at]?.click(); } });
  box.addEventListener('pointermove', e => { const i = $$('[role=option]').indexOf(e.target.closest('[role=option]')); if (i >= 0 && i !== at) { at = i; mark(); } });
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('#pshut')) return box.close(); if (e.target.closest('.p-more')) { all = true; draw(); return q.focus(); }
    const a = e.target.closest('[role=option]'); if (!a) return; if (a.dataset.p) { recent = [a.dataset.p, ...recent.filter(x => x !== a.dataset.p)].slice(0, 5); try { localStorage.setItem(SAVED, JSON.stringify(recent)); } catch {} }
    if (!e.metaKey && !e.ctrlKey) box.close(); });
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'k' && (mac ? e.metaKey : e.ctrlKey) && !e.shiftKey && !e.altKey) { e.preventDefault(); if (box.open) box.close(); else if (!document.querySelector('dialog[open]')) open(); } });
  window.FINDER = { open, key: mac ? '⌘K' : 'Ctrl K' };
})();
