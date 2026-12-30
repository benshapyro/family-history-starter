'use strict';
/* Choosing: the ways to see the family, and the site's own list for picking one thing. */

/* ---------- The five charts ---------- */
/* Each has a small drawing of its own shape beside its name. With large text on a phone they are behind one button, "vbtn". */
const SHAPES = { family: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14M10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6', tree: 'M10 16.500v-4M4 7.500v2.500q0 2.500 2.500 2.500h7q2.500 0 2.500-2.500V7.500M4 7.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4M16 7.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4', fan: 'M2.500 14.500a7.500 7.500 0 0 1 15 0zM7 14.500a3 3 0 0 1 6 0M10 7v4.500M4.700 9.200l3.200 3.200M15.300 9.200l-3.200 3.200', time: 'M3 5h8M7 10h10M5 15h7', places: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14M3 10h14M10 3c4.500 4 4.500 10 0 14M10 3c-4.500 4-4.500 10 0 14' };
const DOWN = '<svg class="down" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg>', TICK = '<svg class="tick1" viewBox="0 0 20 20" aria-hidden="true"><path d="m4.500 10.500 3.500 3.500 7.500-8"/></svg>';
function chartPick(tab) {
  const l = [['family', 'Rings'], ['tree', 'Tree'], ['fan', 'Fan'], ['time', 'Lifelines'], ['places', 'Map']].filter(x => VIEWS.includes(x[0])), svg = k => '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="' + SHAPES[k] + '"/></svg>', now = l.find(x => x[0] === tab) || l[0]; if (l.length < 2) return '';
  return '<button type="button" id="vbtn" aria-expanded="false" aria-label="' + now[1] + '. Choose another chart">' + now[1] + DOWN + '</button><div class="shapes">' + l.map(([k, t]) => '<a href="#/' + k + '"' + (k === tab ? ' aria-current="page"' : '') + '>' + svg(k) + '<b data-t="' + t + '">' + t + '</b></a>').join('') + '</div>';
}

/* ---------- Our own list ---------- */
/* Used instead of the browser's, which looks different on every computer and ignores the design. "parts" is [[heading or '', [[value, words, how many]]]]. The button sends "pick" with the value when one is chosen. */
function choice(id, label, value, parts, hidden) {
  const all = parts.flatMap(x => x[1]), on = all.find(x => x[0] === value) || all[0]; let n = 0;
  const row = ([v, t, many]) => '<div role="option" id="' + id + '-' + n++ + '" data-v="' + esc(v) + '" aria-selected="' + (v === on[0]) + '">' + TICK + '<span>' + esc(t) + '</span>' + (many == null ? '' : '<i>' + many + '</i>') + '</div>';
  return '<div class="choice"><span id="' + id + '-l"' + (hidden ? ' class="sr"' : '') + '>' + esc(label) + '</span><button type="button" id="' + id + '" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="' + id + '-list" aria-labelledby="' + id + '-l" data-v="' + esc(on[0]) + '"><span>' + esc(on[1]) + '</span>' + DOWN + '</button>' +
    '<div class="list1" id="' + id + '-list" role="listbox" aria-labelledby="' + id + '-l" popover="manual">' + parts.map(([head, l]) => head ? '<div role="group" aria-label="' + esc(head) + '"><p aria-hidden="true">' + esc(head) + '</p>' + l.map(row).join('') + '</div>' : l.map(row).join('')).join('') + '</div></div>';
}
if (typeof addEventListener === 'function') (() => { // the build draws the first screen with this file too, where there is no page
  let btn = null, spot = 0, at = 0, typed = '', last = 0; const list = () => document.getElementById(btn.id + '-list'), rows = () => [...list().querySelectorAll('[role=option]')];
  const mark = (i, seen = true) => { const l = rows(); at = Math.max(0, Math.min(l.length - 1, i)); l.forEach((o, j) => o.toggleAttribute('data-at', j === at)); btn.setAttribute('aria-activedescendant', l[at].id); if (seen) l[at].scrollIntoView({ block: 'nearest' }); };
  const shut = () => { if (!btn) return; const b = btn; if (b.isConnected) { list().hidePopover(); b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-activedescendant'); } btn = null; };
  /* Under the button if there is room, otherwise above it and its label, and never off the screen */
  const open = b => { shut(); b.focus({ preventScroll: true }); btn = b; const l = list(); l.style.width = ''; l.showPopover(); const r = b.getBoundingClientRect(), top = b.previousElementSibling.classList.contains('sr') ? r.top : b.parentElement.getBoundingClientRect().top, under = innerHeight - r.bottom - 12, over = top - 12, need = l.scrollHeight + 2, up = need > under && over > under, w = Math.min(Math.max(r.width, l.offsetWidth + 2), innerWidth - 16);
    Object.assign(l.style, { width: w + 'px', left: Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px', maxHeight: Math.max(120, up ? over : under) + 'px', top: up ? 'auto' : r.bottom + 4 + 'px', bottom: up ? innerHeight - top + 4 + 'px' : 'auto' }); b.setAttribute('aria-expanded', 'true'); mark(rows().findIndex(o => o.getAttribute('aria-selected') === 'true')); spot = b.getBoundingClientRect().top; };
  const choose = o => { const b = btn, v = o.dataset.v; shut(); b.focus({ preventScroll: true }); if (v !== b.dataset.v) { rows1(b).forEach(x => x.setAttribute('aria-selected', x === o)); b.dataset.v = v; b.firstChild.textContent = o.querySelector('span').textContent; b.dispatchEvent(new CustomEvent('pick', { detail: v })); } }, rows1 = b => [...document.getElementById(b.id + '-list').querySelectorAll('[role=option]')];
  addEventListener('click', e => { const b = e.target.closest?.('.choice>button'), o = e.target.closest?.('.list1 [role=option]'); if (b) b === btn ? shut() : open(b); else if (o && btn) choose(o); });
  addEventListener('pointerdown', e => { if (btn && !e.target.closest?.('.choice')) shut(); }, true);
  addEventListener('pointermove', e => { const o = btn && e.target.closest?.('.list1 [role=option]'); if (o) mark(rows().indexOf(o), false); });
  addEventListener('focusout', e => { if (e.target === btn && !e.relatedTarget?.closest('.choice') && document.hasFocus()) setTimeout(() => { if (btn && document.activeElement !== btn) shut(); }, 150); });
  addEventListener('mousedown', e => { if (e.target.closest?.('.list1')) e.preventDefault(); }); // the button keeps the focus, so a slow click still chooses
  addEventListener('scroll', e => { if (btn && !e.target.closest?.('.list1') && Math.abs(btn.getBoundingClientRect().top - spot) > 4) shut(); }, true); addEventListener('resize', shut); addEventListener('hashchange', shut);
  addEventListener('keydown', e => { const b = e.target.closest?.('.choice>button'); if (!b || e.metaKey || e.ctrlKey || e.altKey) return; const letter = e.key.length === 1 && e.key !== ' ';
    const take = () => { e.preventDefault(); e.stopPropagation(); };
    if (!btn) { if (['ArrowDown', 'ArrowUp'].includes(e.key)) { take(); open(b); } return; }
    if (e.key === 'Escape') { take(); shut(); } else if (e.key === 'Tab') shut(); else if (e.key === 'Enter' || e.key === ' ') { take(); choose(rows()[at]); }
    else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) { take(); mark({ ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: 1e6 }[e.key]); }
    else if (letter) { take(); const now = performance.now(); typed = now - last < 700 ? typed + e.key.toLowerCase() : e.key.toLowerCase(); last = now; const i = rows().findIndex(o => o.querySelector('span').textContent.toLowerCase().startsWith(typed)); if (i >= 0) mark(i); }
  }, true);
})();

/* Picking out a group is one more way to filter, so it sits with the others in Options and works on every chart. */
function groupPick() {
  const on = GROUPS.map(g => [g, g.people.filter(k => role(P.get(k))).length]).filter(x => x[1]), heads = [...new Set(on.map(x => x[0].head))]; if (!on.length) return '';
  return choice('grp', 'Pick out a group', S.group || '', [['', [['', 'Nobody in particular']]], ...heads.map(h => [h, on.filter(x => x[0].head === h).map(([g, n]) => [g.id, g.title, n])])]);
}
