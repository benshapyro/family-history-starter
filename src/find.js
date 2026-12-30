'use strict';
/* Search: one window in the middle, opened by the Search button, "/" or ⌘K. It finds people, places, stories, records and pages. The people it opens are remembered on this device only. */
(() => {
  const el = id => document.getElementById(id), SAVED = 'family-recent-1', mac = /Mac|iP/.test(navigator.platform), $$ = s => [...box.querySelectorAll(s)];
  let recent = []; try { recent = JSON.parse(localStorage.getItem(SAVED)) || []; } catch {}
  const box = document.createElement('dialog'); box.id = 'pal'; box.setAttribute('aria-label', 'Search');
  box.innerHTML = '<div class="p-top"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12M13.500 13.500 17 17"/></svg><input id="pq" type="search" role="combobox" aria-expanded="true" aria-controls="pres" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="People, places and stories" aria-label="Search people, places and stories"><button type="button" id="pshut" aria-label="Close search"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button></div><div id="pres" role="listbox" aria-label="Results"></div><p class="sr" id="pn" role="status"></p><p class="p-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> Move</span><span><kbd>↵</kbd> Open</span><span><kbd>esc</kbd> Close</span></p>';
  document.body.append(box); const q = el('pq'), res = el('pres'); let at = 0, opened = {};
  const ICONS = { page: 'M5 4h10v12H5zM8 8h4M8 11h4', town: 'M10 17.500s5-5 5-9a5 5 0 0 0-10 0c0 4 5 9 5 9zM10 10a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3', story: 'M10 5.500C8 4 5.500 4 3.500 4.500v11C5.500 15 8 15 10 16.500c2-1.500 4.500-1.500 6.500-1v-11C14.500 4 12 4 10 5.500zM10 5.500v11', record: 'M6 3h5.500L15 6.500V17H6zM11.500 3v3.500H15' };
  const pic = k => '<i aria-hidden="true"><svg viewBox="0 0 20 20"><path d="' + ICONS[k] + '"/></svg></i>';
  const row = (href, lead, name, sub, more = '', say = '') => '<a role="option" tabindex="-1" aria-selected="false" href="' + href + '"' + more + '>' + lead + '<b>' + esc(name) + '</b><small>' + esc(sub || '').replace(/(\d) – (\S)/g, '$1 –⁠ $2') + '</small>' + (say && '<span class="p-why">' + say + '</span>') + '</a>';
  const human = p => row('#/person/' + p.id, '<i class="who" aria-hidden="true" style="--c:var(--d-' + hue(p) + ')">' + esc(callName(p)[0]) + '</i>', p.name, [relates(p), p.alive ? '' : listYears(p.years)].filter(Boolean).join(' · '), ' data-p="' + p.id + '"');
  const part = (title, l) => l.some(Boolean) ? '<div role="group" aria-label="' + title + '"><h3 aria-hidden="true">' + title + '</h3>' + l.join('') + '</div>' : '';
  const pages = () => [['#/family', 'Rings', 'The whole family around you'], ['#/tree', 'Tree', 'Parents, grandparents and further back'], ['#/fan', 'Fan', 'Your ancestors in a half circle'], ['#/time', 'Lifelines', 'Who was alive at the same time'], ['#/stories', 'Stories', ''], ['#/records', 'Records', ''], ['#/places', 'Map', 'How the family came together', 'places globe world towns'], ['#/person/' + READER.id, 'Your page', '', 'my me profile '], ['#/research', SURE, KEEPING ? 'What to look for next' : 'What the labels mean', 'research sure confirmed strong possible'], ['#/pictures', 'Pictures', '', 'photos photographs'], ['#/people', 'Families', 'Everyone, by family name', 'everyone list people surnames names']].filter(x => !OFF.has(x[0].slice(2)) && (x[0] !== '#/pictures' || Object.keys(F.pictures || {}).length));
  function draw(grown) {
    const v = q.value, words = asked(v), typed = plain(v).split(/[^a-z0-9]+/).filter(Boolean), has = t => { const p = plain(t).split(/[^a-z0-9]+/); return (words.length ? words : typed).every(w => p.some(x => x.startsWith(w))); }, there = !!F.chapters && !!F.log; let h = '', n = 0, hint = '';
    const to = typed.length ? pages().filter(x => has(x[1] + ' ' + (x[3] || ''))) : []; // "the" alone is someone still typing
    if (!words.length && !to.length) {
      const close = closeFamily(READER).map(x => x[0]).filter(p => p !== READER), l = recent.map(id => P.get(id)).filter(Boolean);
      h = part(l.length ? 'Recent' : 'Your close family', (l.length ? l : close).slice(0, 5).map(human)) + part('Go to', pages().filter(x => ['#/stories', '#/records', '#/places', '#/people'].includes(x[0])).map(x => row(x[0], pic('page'), x[1], x[2])));
    } else {
      /* "avelar", "the avelar family" and "avelars" all find the family. A name only one person has needs typing in full */
      const kinOf = ws => [...FAMILIES.values()].map(f => { const own = plain(f.n).split(/[^a-z0-9]+/), full = w => own.includes(w) || own.includes(w.replace(/s$/, '')), part1 = w => full(w) || own.some(x => x.startsWith(w)); return ws.every(w => part1(w) || ['the', 'family', 'families'].some(x => x.startsWith(w))) && ws.some(part1) && (ws.some(full) ? 2 : f.l.length > 1 ? 1 : 0) && [f, ws.some(full) ? 2 : 1]; }).filter(Boolean).sort((a, b) => b[1] - a[1] || b[0].l.length - a[0].l.length).slice(0, 3);
      /* The same matching as the search on Stories and Records, so both give the same answers */
      const look = t => { const s = seek(t), kin = kinOf(asked(t)); return { ...s, kin, t, n: s.people.length + s.places.length + s.stories.length + s.records.length + s.lives.length + kin.length }; };
      const tidy = l => l.map(spoken).join(' '), instead = (l, say) => { const m = l.length && look(l.join(' ')); if (m && m.n) { r = m; hint = say + ' Showing ' + tidy(l) + ' instead.'; } };
      let r = look(v);
      if (!r.n && !to.length) { const near = words.map(closest); if (near.join(' ') !== words.join(' ')) instead(near, 'Nothing matches that spelling.'); }
      if (!r.n && !to.length) { const [kin, rest] = sorted1(v); if (kin.length && rest.length) instead(rest, 'Nothing matches all of that.'); }
      n = r.n + to.length;
      const more = (title, l, few) => { const now = few + (opened[title] || 0); return [l.slice(0, now), l.length <= now ? '' : '<button type="button" role="option" aria-selected="false" class="p-more" tabindex="-1" data-g="' + title + '">' + (l.length > now + 60 ? 'Show more. There are ' + l.length : 'Show all ' + l.length) + '</button>']; };
      const block = (title, l, few, draw1) => { const [x, b] = more(title, l, few); return part(title, [...x.map(draw1), b]); };
      const folk = block('People', r.people.map(x => x[1]), 6, human), map = block('Places', r.places.map(x => x[1]), 4, k => row('#/places/@' + k, pic('town'), town(k), place(k).split(', ').slice(1).join(', '))), kin = part('Families', r.kin.map(([f]) => row('#/people/' + f.k, pic('page'), f.n, 'Family name · ' + count1(f.l.length, 'person', 'people')))), go = part('Pages', to.map(x => row(x[0], pic('page'), x[1], x[2])));
      const tale = block('Stories', r.stories.map(x => x[1]), 4, c => row('#/stories/' + c.id, pic('story'), c.title, c.when, '', why(c, r.t))), paper = block('Records', r.records.map(x => x[1]), 5, a => row('#/records/' + a.id, pic('record'), a.title, [a.type, a.date].filter(Boolean).join(', '), '', why(a, r.t))), life = block('People whose story mentions it', r.lives, 4, human);
      /* A family or a place typed in full comes first, then people by name. A page typed by name comes before anything that only mentions the word */
      const named = r.people[0]?.[0] > 1, full = r.places.some(([, k]) => place(k).split(', ').some(x => flat(x) === flat(r.t))), first = r.kin[0]?.[1] > 1;
      h = (hint && '<p class="p-say">' + esc(hint) + '</p>') + (there ? '' : '<p class="p-say">Stories and records are still arriving.</p>') + (named ? '' : go) + (first ? kin : '') + (full ? map + folk : folk + map) + (first ? '' : kin) + tale + paper + life + (named ? go : '');
      if (!n) h = !there ? '<p class="p-say">Nothing yet. Stories and records are still arriving.</p>' : '<p class="p-say">Nothing matches that. Try just a first name, a surname or a town.</p>' + part('Go to', [row('#/people', pic('page'), 'Families', 'Everyone, by family name')]);
    }
    const y = res.scrollTop; res.innerHTML = h; res.scrollTop = grown ? y : 0; $$('[role=option]').forEach((o, i) => { o.id = 'po' + i; }); if (!grown) at = 0; mark(grown); el('pn').textContent = n || words.length ? [hint, count1(n, 'result')].filter(Boolean).join(' ') : '';
  }
  function mark(show) { const l = $$('[role=option]'); l.forEach((o, i) => o.setAttribute('aria-selected', i === at)); if (l[at]) { q.setAttribute('aria-activedescendant', l[at].id); if (show) l[at].scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant'); }
  const open = () => { if (box.open) return; el('memenu')?.hidePopover(); opened = {}; q.value = ''; draw(); box.showModal(); q.focus(); };
  q.oninput = () => { opened = {}; draw(); };
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return box.close(); } const n = $$('[role=option]').length, to = { ArrowDown: (at + 1) % n, ArrowUp: (at + n - 1) % n }[e.key]; if (to !== undefined && n) { e.preventDefault(); at = to; mark(true); } if (e.key === 'Enter' && !e.isComposing && e.target === q) { e.preventDefault(); $$('[role=option]')[at]?.click(); } });
  box.addEventListener('pointermove', e => { const i = $$('[role=option]').indexOf(e.target.closest('[role=option]')); if (i >= 0 && i !== at) { at = i; mark(); } });
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('#pshut')) return box.close(); const m = e.target.closest('.p-more'); if (m) { at = $$('[role=option]').indexOf(m); opened[m.dataset.g] = (opened[m.dataset.g] || 0) + 60; draw(true); return q.focus(); }
    const a = e.target.closest('[role=option]'); if (!a) return; if (a.dataset.p) { recent = [a.dataset.p, ...recent.filter(x => x !== a.dataset.p)].slice(0, 5); try { localStorage.setItem(SAVED, JSON.stringify(recent)); } catch {} }
    if (!e.metaKey && !e.ctrlKey) box.close(); });
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'k' && (mac ? e.metaKey : e.ctrlKey) && !e.shiftKey && !e.altKey) { e.preventDefault(); if (box.open) box.close(); else if (!document.querySelector('dialog[open]')) open(); } });
  window.FINDER = { open, again: () => { if (box.open) draw(true); }, key: mac ? '⌘K' : 'Ctrl K' };
})();
