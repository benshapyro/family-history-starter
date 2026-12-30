'use strict';
/* A person's page beside the chart. On a wide window, "See more" on a card opens the page in the right half and the chart moves over. The address is #/family/ID/page, so Back, a copied link and reloading all show the same thing.
   The chart and the page are always about the same person. A window too narrow for both gets the full page instead. */
const BESIDE = (() => {
  const KEEP = 'family-beside-1', icon = d => '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="' + d + '"/></svg>';
  let share = .5, on = null, spots = new Map(), from = null, raw = 0, rest = 0; try { share = +localStorage.getItem(KEEP) || .5; } catch {}
  const LEAST = () => 380 * Math.min(REM, 1.25), CHART = () => 210 + 250 * REM, can = () => innerWidth > 900 && innerWidth / REM >= 700 && innerWidth >= LEAST() + CHART(); // the least room for the page, and for the chart with its buttons
  const fit = w => Math.round(Math.max(LEAST(), Math.min(innerWidth - CHART(), w))), body = document.body, now = () => fit(share * innerWidth);
  const strip = document.createElement('div'); strip.id = 'strip1'; strip.setAttribute('role', 'region'); strip.setAttribute('aria-label', 'Page beside the chart'); strip.hidden = true; main.before(strip);
  strip.innerHTML = '<div id="edge" role="separator" aria-orientation="vertical" aria-controls="main" aria-label="Width of this page" title="Drag to change the width" tabindex="0"></div><a class="full1">' + icon('M11.500 4H16v4.500M16 4l-5 5M8.500 16H4v-4.500M4 16l5-5') + '<span>Full page</span></a><button type="button" aria-label="Close this page">' + icon('m5 5 10 10M15 5 5 15') + '</button>';
  const edge = $('#edge'), [full, shutter] = [$('a', strip), $('button', strip)];
  function size(w = now()) {
    document.documentElement.style.setProperty('--beside', w + 'px'); body.classList.toggle('snug', (innerWidth - w) / REM < 640);
    const pc = Math.round(w / innerWidth * 100); for (const [k, v] of [['min', Math.round(LEAST() / innerWidth * 100)], ['max', Math.round((innerWidth - CHART()) / innerWidth * 100)], ['now', pc]]) edge.setAttribute('aria-value' + k, v); edge.setAttribute('aria-valuetext', pc + '% of the window');
  }
  /* Opens beside the chart for this person, or closes when there is none. Says whether the chart's room has changed. */
  function set(id) {
    const was = body.classList.contains('beside'), want = !!id; body.classList.toggle('beside', want); strip.hidden = !want; if (want) { size(); full.href = '#/person/' + id; }
    if (!want) { word.textContent = ''; from = null; body.classList.remove('dragging', 'letgo'); } if (want !== was) { body.classList.toggle('snug', want && body.classList.contains('snug')); if (want) { body.classList.add('opening'); setTimeout(() => body.classList.remove('opening'), 250); } else { main.removeAttribute('aria-label'); on = null; } }
    return want !== was;
  }
  /* Fills it, unless it already shows this person: a filter or a wider window must not close what the reader has opened. Back returns to the same place on the page. */
  function fill(id, part, moved) {
    main.setAttribute('aria-label', P.get(id).name); const again = history.state?.seen && spots.has(location.hash); if (!history.state?.seen) history.replaceState({ ...history.state, seen: 1 }, '');
    if (on !== id) { person(id); on = id; main.scrollTop = again ? spots.get(location.hash) : 0; under(); if (moved) main.focus({ preventScroll: true }); }
    if (part && !again) $('#' + CSS.escape(part), main)?.scrollIntoView();
  }
  /* Closing gives the keyboard back to the person on the chart, or in Rings, where the dots can't be reached one by one, to the chart. The chart is drawn again first, so the router calls land() when it is ready. */
  let left = null; const close = () => { const [, v, id] = location.hash.split('/'); left = id; location.hash = '#/' + v; };
  const land = () => { const id = left, a = document.activeElement; left = null; if (id && (a === body || !a?.isConnected || a === main || strip.contains(a))) ($('[data-p="' + id + '"][tabindex]', $('#chart')) || $('.art[tabindex]', $('#chart')) || $('#views [aria-current]'))?.focus({ preventScroll: true }); };
  /* Not everyone is on every chart. Then a line on the chart says so, and says who is marked instead. */
  const word = document.createElement('p'); word.id = 'stand1'; word.setAttribute('role', 'status'); strip.before(word);
  function note(p, marked) { const n = esc(callName(p)); word.innerHTML = marked === p ? '' : n + ' isn’t on this chart.' + (marked ? ' The dashed outline is ' + esc(callName(marked)) + ', the nearest relative who is.' : '') + (view !== 'family' && role(p) ? ' <a href="#/family/' + p.id + '/page">See ' + n + ' in Rings</a>' : ''); }
  /* The reader has moved Tree or Fan to other people. The person stays open, so they are marked again if they are still there, and the line is written again. The chart itself stays where the reader put it. */
  const again = () => { const p = P.get(on); if (p) note(p, P.get(api.stay(on))); };
  const under = () => strip.classList.toggle('moved1', main.scrollTop > 0);
  shutter.onclick = close; main.addEventListener('scroll', () => { under(); if (on && location.hash.split('/')[2] === on) spots.set(location.hash, main.scrollTop); }, { passive: true });

  addEventListener('resize', () => { if (on) size(); });
  /* The edge: drag it, use the arrow keys, or double-click to go back to half. Pulled in very small, it is a card again. */
  const small = () => raw < LEAST() - 80, keep = w => { share = w / innerWidth; try { localStorage.setItem(KEEP, share.toFixed(4)); } catch {} };
  edge.onpointerdown = e => { if (e.button) return; e.preventDefault(); edge.focus({ preventScroll: true }); edge.setPointerCapture(e.pointerId); from = e.clientX; raw = main.offsetWidth; body.classList.add('dragging'); };
  edge.onpointermove = e => { if (from === null) return; raw = innerWidth - e.clientX; size(fit(raw)); body.classList.toggle('letgo', small()); };
  edge.onpointerup = edge.onpointercancel = e => { if (from === null) return; const moved = Math.abs(e.clientX - from) > 3; from = null; body.classList.remove('dragging', 'letgo'); if (!moved) return size(); if (small()) { const [, v, id] = location.hash.split('/'); location.hash = '#/' + v + '/' + id; return; } keep(fit(raw)); settle(); };
  const half = () => { share = .5; try { localStorage.removeItem(KEEP); } catch {} size(); settle(); };
  edge.ondblclick = half;
  edge.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); return half(); } const w = main.offsetWidth, to = { ArrowLeft: w + 40, ArrowRight: w - 40, Home: 0, End: 1e5 }[e.key]; if (to === undefined) return; e.preventDefault(); keep(fit(to)); size(); clearTimeout(rest); rest = setTimeout(settle, 250); };
  const settle = () => { if (on) remount(true); };

  /* Beside a chart, a link to a person changes both halves. A new tab still opens the full page. The charts keep the person who is open. */
  addEventListener('click', e => {
    if (!READY || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || !CHARTS[view] || view === 'places' || !can()) return;
    const a = e.target.closest?.('a[href^="#/"]'); if (!a || a.target || a === full) return; const [, v, id, part] = a.hash.split('/');
    if (v === 'person' && P.has(id) && (main.contains(a) || panel.contains(a) || on && a.closest('dialog'))) { e.preventDefault(); location.hash = '#/' + view + '/' + id + '/page' + (part ? '/' + part : ''); }
    else if (on && a.closest('#views') && CHARTS[v]) { e.preventDefault(); location.hash = '#/' + v + '/' + on + '/page'; }
  });
  return { can, set, fill, close, land, note, again, size, get on() { return on; } };
})();
