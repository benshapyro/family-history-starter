'use strict';
/* The page about one person: a short life that opens up. The main moments stand on a line of years, each with its photo, its paper and what proves it. The rest opens in place.
   The reader's own page is in pages.js. */
const SEEN = { copy: 'We read a typed copy, not the original.', index: 'We have only seen this in an index.', search: 'We have only seen this in search results, and have not opened the page.' };
const personPage = (() => {
const svg = d => '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="' + d + '"/></svg>', TICK = svg('m4.500 10.500 3.500 3.500 7.500-8'), DOWN = svg('m5.500 8 4.500 4.500L14.500 8'), X = svg('m5 5 10 10M15 5 5 15'), LEFT = svg('M12 4.500 6.500 10l5.500 5.500'), RIGHT = svg('M8 4.500 13.500 10 8 15.500');
const BOOK = svg('M10 5.500C8 4 5.500 4 3.500 4.500v11C5.500 15 8 15 10 16.500c2-1.500 4.500-1.500 6.500-1v-11C14.500 4 12 4 10 5.500zM10 5.500v11'), PICS = svg('M3 4.500h14v11H3zM3 13l4-4 3.500 3.500 2-2L17 14M12.500 7.500h.01'), PAGES1 = svg('M5 2.500h7l3.500 3.500v11.500H5zM12 2.500V6h3.500M8 10h5M8 13h5');
const ys = s => (String(s || '').match(/\b(?:[5-9]\d\d|1\d{3}|20\d\d)\b/g) || []).map(Number), his = p => p === READER ? 'your' : { m: 'his', f: 'her' }[sex(p)] || 'their', cap = s => s[0].toUpperCase() + s.slice(1), low = s => s[0].toLowerCase() + s.slice(1);
const kindOf = s => s.kind.replace(/ \(.*/, ''), first = p => callName(p);

/* ---------- What the page knows ---------- */
/* Every dated thing in a life, with the papers that prove it and the pictures taken there. A paper goes with the event it is the source for. A picture goes with the event at the same place, nearest in time. */
function lifeOf(p) {
  const all = Object.entries(F.pictures).filter(([, x]) => x.people.includes(p.id) || x.of?.includes(p.id)), docs = recordsOf(p);
  const l = p.facts.map(f => ({ ...f, y: ys(f.sort)[0] || ys(f.date)[0] || null, recs: [], pics: [], hear: [] })), born = l.find(m => /^(Born|Birth reg|Bapt)/.test(m.label));
  const loose = { recs: [], pics: [] }, near = (list, y) => list.sort((a, b) => Math.abs((a.y || 9999) - y) - Math.abs((b.y || 9999) - y) || (b.y || 0) - (a.y || 0))[0];
  for (const a of docs) { const m = l.filter(m => m.src?.includes(a.src)); const to = near(m, a.year || 0); (to ? to.recs : loose.recs).push(a); }
  for (const [k, x] of all) {
    const y = ys(x.title).at(-1) || ys(x.text)[0], mine = x.of?.includes(p.id), here = x.place ? l.filter(m => m.place === x.place) : [], same = l.filter(m => m.y === y);
    const to = mine ? near(same.filter(m => m.place === x.place).concat(same), y) : near(here, y || 0);
    if (to) to.pics.push(k); else if (mine && y) l.push({ y, sort: String(y), date: String(y), photo: k, label: '', recs: [], pics: [k], hear: [], src: [], conf: 'Confirmed' }); else loose.pics.push(k);
  }
  for (const h of p.hear || []) { const y = ys(h.title)[0], to = l.find(m => y && m.y === y) || l.find(m => m.hear.length) || l.at(-1); to?.hear.push(h); }
  for (const c of KIDS.get(p.id) || []) {
    const y = /^(born )?(about )?\d{4}\b/.test(c.years) && ys(c.years)[0]; if (!y) continue;
    const told = l.find(m => /\b(born|birth)\b/.test(m.label) && !/^(Born|Birth)/.test(m.label) && (m.y === y || m.label.includes(first(c)))) || l.find(m => /\b(registered|baptised|christened)\b/i.test(m.label) && Math.abs((m.y || 0) - y) < 3 && names(m.label, c));
    if (told) told.arrives ||= c; else l.push({ y, sort: String(y) + '-05', date: (/^(born )?about/.test(c.years) ? 'About ' : '') + y, child: c, label: '', recs: [], pics: [], hear: [], src: [], conf: c.link });
  }
  l.sort((a, b) => (a.sort || 'z').localeCompare(b.sort || 'z'));
  const end = l.find(m => /^(Died|Buried|Death)/.test(m.label));
  return { l, loose, all: all.map(x => x[0]), docs, by: born && /^\d{4}$|^\d+ \w+ \d{4}$/.test(born.date) ? born.y : null, dy: end?.y || null, born: /^Born/.test(born?.label) && exactly(born.date) ? born.sort : null, died: /^Died/.test(end?.label) && exactly(end.date) ? end.sort : null };
}
/* An event like "Son Carlo registered" is already that child's arrival, so the birth isn't said again. */
function names(label, c) { return /^(Son|Daughter|Twin|Child|First|Eldest|Youngest)/.test(label) && [first(c), c.name.split(' ')[0]].some(w => label.split(/ (?:registered|baptised|christened)\b/i)[0].split(/[^\p{L}’'-]+/u).includes(w)); }
const maps = x => /\b(map|plan|from the air)\b/i.test(x.title);
/* The picture at the top: the one the family chose in the data ("top"), or else the best one we have. */
function leadOf(p, life) {
  const l = life.all.map(k => [k, F.pictures[k]]), best = t => l.filter(t).sort((a, b) => b[1].w * b[1].h - a[1].w * a[1].h)[0]?.[0];
  return (F.pictures[p.top] ? p.top : null) || best(([, x]) => x.of?.includes(p.id) && !x.film) || best(([, x]) => x.own && !x.film) || best(([, x]) => !maps(x) && x.w >= x.h * .9 && x.w >= 700) || best(([, x]) => !maps(x)) || null;
}
const score = m => (/^(Born|Married|Died|Became|Joined|Killed)/.test(m.label) ? 4 : 0) + (m.child ? 4 : 0) + (m.photo || m.hear.length ? 3 : 0) + (m.pics.length ? 2 : 0) + (m.recs.some(r => r.img) ? 1 : 0) - (RANK[m.conf] < 2 ? 1 : 0) - (/\b(applying|applied) to marry\b|licen[cs]e|^Banns/i.test(m.label) ? 3 : 0);
const onLine = m => +/^(root|ancestor)$/.test(role(m.child || m.arrives) || ''); // the child the reader descends from
/* The moments that stand for a whole life: birth, marriages, up to four children (the reader's own line first) and death, then the best of each decade that has nothing yet, then the best of the rest. */
function mainOf(l, most) {
  const pick = new Set([l.find(m => /^Born/.test(m.label)), ...l.filter(m => /^Married/.test(m.label)), l.find(m => /^Died/.test(m.label))].filter(Boolean)), dec = m => m.y && Math.floor(m.y / 10), kids = l.filter(m => m.child || m.arrives), by = [...l].filter(m => !kids.includes(m) && !/^Buried/.test(m.label)).sort((x, y) => score(y) - score(x)), add = m => { if (m && pick.size < most) pick.add(m); };
  kids.sort((x, y) => onLine(y) - onLine(x) || x.y - y.y).slice(0, 4).forEach(add); for (const m of by) if (m.y && RANK[m.conf] > 1 && ![...pick].some(q => dec(q) === dec(m))) add(m);
  for (const m of by) if (!m.photo || [...pick].filter(q => q.photo).length < 2) add(m); return l.filter(m => pick.has(m));
}


/* ---------- Small parts ---------- */
const pic = (k, sizes, extra = '') => { const x = F.pictures[k]; return '<img ' + picture('pictures', x.file, x.w, x.h, sizes) + ' width="' + x.w + '" height="' + x.h + '" alt="' + esc(x.title) + '" loading="lazy"' + extra + '>'; };
const photo = (k, sizes, words, cls = '', more = '') => { const x = F.pictures[k]; return '<figure class="pf' + cls + '" style="--ar:' + (x.w / x.h).toFixed(3) + ';--w:' + x.w + 'px"><button data-see="' + k + '" aria-label="Look closer: ' + esc(x.title) + '">' + pic(k, sizes) + (x.film ? '<span class="flm">' + PLAY + esc(x.film) + '</span>' : '') + '</button>' + (words ? '<figcaption><b>' + esc(x.title) + '</b>' + (words > 1 ? ' ' + esc(x.text) : '') + more + '</figcaption>' : '') + '</figure>'; };
const paper = a => { const i = a.img?.[a.cover || 0]; return '<a class="pap" href="#/records/' + a.id + '"><span>' + (i ? '<img ' + picture('scans', ...i.slice(0, 3), () => Math.ceil(Math.max(200, 130 * i[1] / i[2])) + 'px') + ' alt="" loading="lazy" style="object-position:' + (i[1] / i[2] > 3 ? '0' : '50%') + ' ' + (a.pos ?? 0) + '%">' : esc(a.type)) + '</span><b>' + esc(a.title) + '</b><small>' + esc(a.hyp ? 'A lead, not proof' : a.date) + '</small></a>'; };
/* What proves something, in one quiet line. A tick is Confirmed, any other grade is said in words. Opening it gives the doubts, the papers and the sources. */
function proof(m) {
  if (!m.src?.length) return ''; const kinds = [...new Set(m.src.map(s => kindOf(F.sources[s])))], rest = kinds.length - 1;
  return '<details class="prf"><summary>' + (m.conf === 'Confirmed' ? '<i class="okd" role="img" aria-label="Confirmed">' + TICK + '</i>' : '') + '<span>' + (RANK[m.conf] === 2 ? '<b>Strong</b> ' : '') + esc(kinds[0]) + (rest ? ' and ' + rest + ' more' : '') + '</span>' + DOWN + '</summary><div><p class="gr">' + badge(m.conf) + ' ' + cap(MEANS[m.conf]) + '.</p>' + (m.note ? '<p>' + esc(m.note) + '</p>' : '') +
    (m.recs.length ? '<div class="paps">' + m.recs.map(paper).join('') + '</div>' : '') + '<ul>' + m.src.map(s => F.sources[s]).map(x => '<li><b>' + esc(x.kind) + '.</b> ' + esc(x.cite) + (x.url ? ' <a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">Open the source site</a>' : '') + (SEEN[x.seen] ? ' ' + SEEN[x.seen] : '') + '</li>').join('') + '</ul></div></details>';
}
const tickNote = l => l.some(m => m.src?.length && m.conf === 'Confirmed') ? '<p class="tkn"><i class="okd" aria-hidden="true">' + TICK + '</i><span>Confirmed by records or by close family</span></p>' : '';
const hearing = h => '<figure class="hr1"><' + (h.poster ? 'video controls playsinline preload="none" width="640" height="486" poster="sounds/' + h.poster + '"' : 'audio controls preload="none"') + ' src="sounds/' + h.file + '" aria-label="' + esc(h.title) + '"></' + (h.poster ? 'video' : 'audio') + '><figcaption><b>' + esc(h.title) + '</b> ' + esc(h.text) + (h.length ? ' ' + esc(h.length) + '.' : '') + (h.url ? ' <a href="' + esc(h.url) + '" target="_blank" rel="noopener noreferrer">Where it came from</a>' : '') + '</figcaption>' + (h.words ? '<details class="prf"><summary><span>Read the words</span>' + DOWN + '</summary><div><p class="muted">Written down by computer and tidied a little, so a few words may be wrong.</p>' + h.words.map(t => '<p>' + esc(t) + '</p>').join('') + '</div></details>' : '') + '</figure>';
/* Where it happened, without any part the words before it have already said. */
const where = m => { const l = place(m.place).split(', ').filter(x => !m.label.includes(x)); return l.length ? '<span class="at">, ' + esc(l.join(', ')) + '</span>' : ''; };
const what = m => m.child ? '<a class="cb" href="#/person/' + m.child.id + '"><span>' + esc(first(m.child)) + '</span> was born</a>' : m.photo ? esc(F.pictures[m.photo].title.replace(/,? (in )?(\w+ )?\d{4}$/, '')) : esc(m.label) + (m.place ? where(m) : '');
const doubt = m => RANK[m.conf] < 2 ? badge(m.conf) + ' ' : '';

/* The family drawn as a small tree: parents, then the person with whoever they married, then children. Brothers and sisters are one tap away. */
function around(p) {
  const old = (a, b) => bornAbout(a) - bornAbout(b), kids = [...(KIDS.get(p.id) || [])].sort(old), mk = MAYBE_KIDS.get(p.id) || [], sibs = [...siblings(p)].sort(old), w = (x, m, f, n) => ({ m, f }[sex(x)] || n), half = x => p.father && p.mother && x.father && x.mother && (p.father !== x.father || p.mother !== x.mother), brood = (x, t) => unsure(p, x) ? 'Possible ' + low(t) : half(x) ? 'Half-' + low(t) : t;
  const one = (x, word, maybe) => '<a class="kin' + (maybe ? ' lead1' : '') + (x === p ? ' me" aria-current="page' : '') + '" href="#/person/' + x.id + '"><i aria-hidden="true">' + esc(first(x)[0]) + '</i><b>' + esc(x === p ? first(x) : x.short || x.name) + '</b>' + (word ? '<small>' + word + '</small>' : '') + '</a>';
  const row = (l, c) => l.length ? '<div class="krow ' + c + ' kw' + l.length + '" style="--n:' + l.length + '">' + l.join('') + '</div>' : '';
  const up = [...['father', 'mother'].filter(k => p[k]).map(k => one(P.get(p[k]), cap(k))), ...maybeOf(p).filter(x => x[1]).map(([k, q]) => one(q, 'Possible ' + k, 1))], down = [...kids.map(k => one(k, w(k, 'Son', 'Daughter', 'Child'))), ...mk.map(k => one(k, 'Possible ' + w(k, 'son', 'daughter', 'child'), 1))], most = 6;
  if (!up.length && !down.length && !sibs.length && !(p.spouse || []).length) return '';
  /* A line is a claim, so one is drawn only where it is true and settled: from two known parents, and to children who all belong to the couple shown */
  const wed = p.spouse || [], upOk = !maybeOf(p).length, downOk = !mk.length && kids.every(k => { const other = [k.father, k.mother].filter(x => x && x !== p.id); return wed.length === 1 ? other.length === 1 && other[0] === wed[0] : !wed.length; });
  const n = sibs.length, sis = n && sibs.every(s => sex(s) === 'f'), bro = n && sibs.every(s => sex(s) === 'm'), fold = (t, l) => '<details class="fd"><summary><span>' + t + '</span>' + DOWN + '</summary><div class="krow">' + l.join('') + '</div></details>';
  return '<section class="kinbox"><h2>' + cap(his(p)) + ' family</h2><div class="kt">' + row(up, 'ku' + (upOk ? '' : ' offd')) + row([one(p, ''), ...(p.spouse || []).map(s => one(P.get(s), w(P.get(s), 'Husband', 'Wife', 'Married')))], 'km' + (upOk ? '' : ' offu') + (downOk ? '' : ' offd')) + row(down.slice(0, down.length > most + 1 ? most : 99), 'kds' + (downOk ? '' : ' offu')) + '</div>' + (down.length > most + 1 ? fold((down.length - most) + ' more children', down.slice(most)) : '') +
    (n ? fold(count1(n, bro ? 'brother' : sis ? 'sister' : 'brother or sister', bro ? 'brothers' : sis ? 'sisters' : 'brothers and sisters'), sibs.map(s => one(s, brood(s, w(s, 'Brother', 'Sister', 'Brother or sister')), unsure(p, s)))) : '') + '</section>';
}
/* The reader's own family: grandparents, parents, then the reader with brothers, sisters and whoever they married, then children. Each grandparent wears the colour of their side, and their surname says which side that is. */
function mine(p) {
  const old = (a, b) => bornAbout(a) - bornAbout(b), w = (x, m, f, n) => ({ m, f }[sex(x)] || n), sibs = [...siblings(p)].sort(old), kids = [...(KIDS.get(p.id) || [])].sort(old), wed = (p.spouse || []).map(k => P.get(k)).filter(Boolean), full = x => p.father && p.mother && x.father === p.father && x.mother === p.mother;
  const one = (x, word, name, maybe) => { const inside = '<i aria-hidden="true">' + esc(callName(x)[0]) + '</i><b>' + esc(name || x.short || x.name) + '</b>' + (word ? '<small>' + word + '</small>' : ''), a = ' data-k="' + x.id + '" style="--c:var(--' + hue(x) + ');--d:var(--d-' + hue(x) + ')"'; return x === p ? '<span class="kin me"' + a + '>' + inside + '</span>' : '<a class="kin' + (maybe ? ' lead1' : '') + '"' + a + ' href="#/person/' + x.id + '">' + inside + '</a>'; };
  const called1 = x => /\S \S/.test(x.short || '') ? x.short : [...new Set([callName(x), x.name.replace(/ \(.*/, '').split(' ').at(-1)])].join(' '); // some are known only by a first name
  /* Two rows across both sides, so the parents always start level. A possible parent has a dashed ring, a word, and no line. */
  const known = q => ['father', 'mother'].filter(k => q[k]).map(k => [k, P.get(q[k])]), ups = [...known(p).map(x => [...x, 0]), ...maybeOf(p).map(x => [...x, 1])], older = ups.map(([k, q, maybe]) => maybe ? [] : [...known(q).map(([j, g]) => one(g, '<span class="far">' + cap(k) + '’s ' + j + '</span>', called1(g))), ...maybeOf(q).map(([j, g]) => one(g, 'Possible<span class="far"> ' + k + '’s ' + j + '</span>', called1(g), 1))]), grand = older.some(l => l.length), col = i => ' style="grid-column:' + (i + 1) + '"';
  const maybes = (MAYBE_KIDS.get(p.id) || []).map(x => one(x, 'Possible ' + w(x, 'son', 'daughter', 'child'), callName(x), 1));
  if (!ups.length && !sibs.length && !kids.length && !wed.length && !maybes.length) return '';
  const near = sibs.length + wed.length < 4 ? sibs : [], few = l => '<div class="krow' + (l.length < 5 ? ' fits' : '') + '">' + l.join('') + '</div>', most = kids.length > 7 ? 6 : 7, brood = x => { const t = w(x, 'Brother', 'Sister', 'Brother or sister'); return unsure(p, x) ? 'Possible ' + low(t) : full(x) || !(x.father && x.mother && p.father && p.mother) ? t : 'Half-' + low(t); };
  const fold = (t, l) => '<details class="fd"><summary><span>' + t + '</span>' + DOWN + '</summary><div class="krow">' + l.join('') + '</div></details>', child = x => one(x, w(x, 'Son', 'Daughter', 'Child'), callName(x));
  return '<section class="kinbox mytree"><h2>Your family</h2><div class="kt">' + (grand ? '<p class="gps">Your grandparents</p>' : '') + (ups.length ? '<div class="ups">' + older.map((l, i) => l.length ? '<div class="krow gp1"' + col(i) + '>' + l.join('') + '</div>' : '').join('') + ups.map(([k, q, maybe], i) => '<div class="krow pa1"' + col(i) + '>' + one(q, maybe ? 'Possible ' + k : cap(k), callName(q), maybe) + '</div>').join('') + '</div>' : '') + few([...(wed.length ? [...near, p] : [...near, p].sort(old)).map(x => one(x, x === p ? 'You' : brood(x), callName(x))), ...wed.map(x => one(x, w(x, 'Husband', 'Wife', 'Married'), callName(x)))]) + (kids.length || maybes.length ? few([...kids.slice(0, most).map(child), ...maybes]) : '') + '</div>' +
    (kids.length > most ? fold((kids.length - most) + ' more children', kids.slice(most).map(child)) : '') + (sibs.length > near.length ? fold(sibs.length + ' brothers and sisters', sibs.map(x => one(x, brood(x), callName(x)))) : '') + '</section>';
}
/* The lines, drawn once the faces have their places. A line is a claim, so there is one only where both ends are known and settled, and none where a row has wrapped. */
function ties() {
  const box = $('.mytree .kt', main); if (!box) return; $('svg.ties', box)?.remove(); const p = P.get(on), at = new Map($$('[data-k]', box).map(e => [e.dataset.k, e])), b0 = box.getBoundingClientRect(), spot = id => { const e = at.get(id); if (!e) return null; const r = $('i', e).getBoundingClientRect(), q = e.getBoundingClientRect(); return { x: r.x + r.width / 2 - b0.x, y: r.y + r.height / 2 - b0.y, r: r.width / 2, end: q.bottom - b0.y }; };
  const couples = [...['father', 'mother'].map(k => P.get(p[k])).filter(Boolean).map(q => [[q.father, q.mother], [q.id]]), [[p.father, p.mother], [p.id, ...siblings(p).filter(x => p.father && p.mother && x.father === p.father && x.mother === p.mother && !unsure(p, x)).map(x => x.id)]]], kids = KIDS.get(p.id) || [], wed = p.spouse || [];
  if (wed.length < 2) couples.push([[p.id, wed[0]], kids.every(k => { const other = [k.father, k.mother].filter(x => x && x !== p.id); return wed.length ? other[0] === wed[0] : !other.length; }) ? kids.map(k => k.id) : []]); let d = '';
  for (const [who, down] of couples) {
    const a = who.filter(Boolean).map(spot).filter(Boolean), c = down.map(spot).filter(Boolean); if (!a.length || a.some(s => Math.abs(s.y - a[0].y) > 2)) continue; a.sort((x, y) => x.x - y.x);
    if (a.length > 1) d += 'M' + (a[0].x + a[0].r + 4) + ' ' + a[0].y + 'H' + (a[1].x - a[1].r - 4);
    if (!c.length || c.some(s => Math.abs(s.y - c[0].y) > 2) || c[0].y - c[0].r < Math.max(...a.map(s => s.end))) continue; c.sort((x, y) => x.x - y.x); const mid = (a[0].x + a.at(-1).x) / 2, top = c[0].y - c[0].r - 4, bar = top - 10, from = a.length > 1 ? a[0].y : a[0].end + 2, xs = [mid, ...c.map(s => s.x)];
    d += 'M' + mid + ' ' + from + 'V' + bar + 'M' + Math.min(...xs) + ' ' + bar + 'H' + Math.max(...xs) + c.map(s => 'M' + s.x + ' ' + bar + 'V' + top).join('');
  }
  if (d) box.insertAdjacentHTML('afterbegin', '<svg class="ties" aria-hidden="true"><path d="' + d + '"/></svg>');
}
/* How the reader is joined to them: every step, behind one line that already says how sure the whole line is. */
function joinedTo(p) {
  const { html, worst, note } = related(p); if (!html) return '';
  return '<details class="fd rel"><summary><span>How you’re related<small>' + (worst === 'Confirmed' ? 'Every step is confirmed' : 'The least certain step is ' + worst) + '</small></span>' + DOWN + '</summary>' + html + (note ? '<p class="muted">' + note + '</p>' : '') + '</details>';
}
/* Where to go from here. */
const goes = p => { const go = (to, icon, t) => '<a href="' + to + '">' + icon + '<span>' + t + '</span></a>', home = p === START || p === READER;
  return '<nav class="goes" aria-label="More about ' + (p === READER ? 'you' : esc(first(p))) + '">' + (role(p) ? go('#/family/' + p.id, WAYS.tree, p === READER ? 'See yourself in the family' : 'See ' + esc(first(p)) + ' in the family') : '') + (p === ROOT || home && ROOT === START ? '' : go(address(home ? null : p) + '#/family', WAYS.tree, home ? 'Back to my tree' : 'See ' + esc(first(p)) + '’s own tree')) + (!OFF.has('places') && PLACED.get(p.id).length ? go('#/places/@' + (MAPPED(HOME(p)) ? HOME(p) : PLACED.get(p.id)[0]), WAYS.map, 'On the map') : '') + (FAMILIES.get(familyKey(p))?.l.length > 1 ? go('#/people/' + familyKey(p), WAYS.tree, 'The ' + esc(familyOf(p)) + ' family') : '') + go('#/family/' + p.id + '/with', WAYS.kin, p === READER ? 'How you’re related to someone' : 'Related to someone else') + '</nav>'; };
/* The reader's own page fills up with stories that name their parents, then their grandparents. */
const nearStories = p => { const out = new Map(storiesOf(p).map(c => [c, 'You’re in this one'])), up = q => ['father', 'mother'].filter(k => q[k]).map(k => [P.get(q[k]), k]); for (const [q, word] of [...up(p), ...(p.spouse || []).map(k => [P.get(k), wife(P.get(k))]), ...up(p).flatMap(([q]) => up(q).map(([g, k]) => [g, 'grand' + k]))]) for (const c of storiesOf(q).slice(0, 2)) if (!out.has(c)) out.set(c, 'With your ' + word + (word.startsWith('grand') ? ', ' + first(q) : '')); return out; };
const saga = p => { const own = p === READER, tell = own && nearStories(p), l = (own ? [...tell.keys()] : storiesOf(p)).slice(0, 3); return l.length ? '<div class="sagas"><h2>' + (own ? 'Stories from your family' : (l.length > 1 ? 'Stories ' : 'A story ') + ({ m: 'he’s', f: 'she’s' }[sex(p)] || 'they’re') + ' in') + '</h2>' + l.map(c => { const k = c.shot || c.pics?.[0]?.[1], doc = !k && c.docs?.map(d => F.artifacts.find(a => a.id === d)).find(a => a?.img); return '<a href="#/stories/' + c.id + '">' + (k ? '<img ' + picture('pictures', F.pictures[k].file, F.pictures[k].w, F.pictures[k].h, () => '120px') + ' alt="" loading="lazy"' + looking(F.pictures[k]) + '>' : doc ? '<img ' + picture('scans', ...doc.img[0].slice(0, 3), () => '120px') + ' alt="" loading="lazy"' + looking(doc) + '>' : '<i>' + BOOK + '</i>') + '<span><b>' + esc(c.title) + '</b>' + (own ? '<small>' + esc(tell.get(c)) + '</small>' : '') + '</span></a>'; }).join('') + '</div>' : ''; };
/* The words at the top. A long life starts with its short version, and the rest opens in place. */
function words(p) { const long = p.bio && p.card && p.card !== p.bio, top = long ? p.card : p.bio; return (top ? '<p class="bio">' + esc(top) + '</p>' : '') + (long ? '<details class="prf all"><summary><span>Read ' + his(p) + ' life in full</span>' + DOWN + '</summary><div><p class="bio">' + esc(p.bio) + '</p></div></details>' : ''); }
function doubts(p) { if (possible(p)) return '<p class="note1"><b>Not proven.</b> ' + esc((KEEPING && p.proof) || 'This person is a lead, not a settled ancestor.') + '</p>'; return p.link !== 'Confirmed' && p.link !== 'Strong' ? '<p>' + sure(p) + '</p>' : ''; }
const heading = p => { const [, name, aka] = p.name.match(/^(.*?)(?: \((born .*)\))?$/); return '<h1>' + esc(name) + '</h1><p class="lede"><span>' + called(p) + '</span> <span class="yrs">' + esc(p.years) + '</span>' + '</p>' + (aka ? '<p class="lede aka">' + cap(esc(aka)) + '</p>' : ''); };
const times = p => p.times ? '<section class="tm1"><h2>What life was like</h2>' + p.times.map(t => '<p>' + esc(t.text) + ' <small>' + esc(F.sources[t.src].cite) + (F.sources[t.src].url ? ' <a href="' + esc(F.sources[t.src].url) + '" target="_blank" rel="noopener noreferrer">Where it came from</a>' : '') + '</small></p>').join('') + '<p class="muted">This is about the place or the trade. It is not a record of ' + esc(first(p)) + '.</p></section>' : '';
const asks = p => KEEPING && p.open.length ? '<details class="fd"><summary><span>Still to find out<small>' + count1(p.open.length, 'question') + '</small></span>' + DOWN + '</summary><ul>' + p.open.map(o => '<li>' + esc(o) + '</li>').join('') + '</ul></details>' : '';

/* ---------- The line of years ---------- */
const sure1 = (m, life) => life.born && exactly(m.date) && !/^Buried/.test(m.label); // both days are known, so the age is too
function moment(m, p, life) {
  const shots = m.pics.filter(k => k !== life.lead), top = m.hear.length ? null : shots.find(k => F.pictures[k].of?.includes(p.id)) || shots.find(k => !maps(F.pictures[k])) || shots[0], rest = life.brief ? [] : shots.filter(k => k !== top), rec = !top && !m.hear.length && m.recs.find(a => a.img && a.img[a.cover || 0][1] / a.img[a.cover || 0][2] < 2.4 && !a.hyp), age = life.by && m.y && m.y > life.by && (!life.dy || m.y <= life.dy) && !/\baged\b/i.test(m.label) ? (sure1(m, life) ? turned(life.born, m.sort) : m.y - life.by) : 0;
  return '<li class="mo' + (m.child ? ' kid' : '') + '"><div class="ln1"><time>' + esc(cap(m.date || 'Undated')) + '</time>' + (age && (m.child || /^(Married|Died|Became)/.test(m.label)) ? '<small>aged ' + (sure1(m, life) ? '' : 'about ') + age + '</small>' : '') + '</div><div class="mt' + (rec ? ' has' : '') + '"><div>' + (m.photo ? '' : '<p class="wh">' + doubt(m) + what(m) + '</p>' + proof(m)) + '</div>' + (rec ? '<a class="scan" href="#/records/' + rec.id + '" aria-label="' + esc(rec.title) + '"><img ' + picture('scans', ...rec.img[rec.cover || 0].slice(0, 3), () => '140px') + ' alt="" loading="lazy" style="object-position:50% ' + (rec.pos ?? 0) + '%"></a>' : '') + '</div>' +
    (life.brief ? m.hear.slice(0, 1) : m.hear).map(hearing).join('') + (top ? photo(top, () => '(min-width:1000px) 640px, 100vw', 2, F.pictures[top].of?.includes(p.id) ? '' : ' sm') : '') + (rest.length ? '<div class="xtra">' + rest.map(k => photo(k, () => '240px', 1)).join('') + '</div>' : '') + '</li>';
}
/* "less" is the button that goes back to the main moments, when there is one. */
function line(p, life, l, less = '') {
  if (!l.length) return ''; const { by, dy } = life, dec = new Map(); for (const m of l) { const k = m.y ? Math.floor(m.y / 10) * 10 : 0; dec.set(k, [...(dec.get(k) || []), m]); }
  const list = x => '<ol class="mos">' + x.map(m => moment(m, p, life)).join('') + '</ol>', flat = life.brief || l.length < 7, top = '<div class="lh">' + head('life', cap(his(p)) + ' life') + less + '</div>' + tickNote(l);
  return '<section class="life' + (flat ? ' flat' : '') + '">' + top + (flat ? list(l) : [...dec].map(([k, x]) => {
    const last = Math.min(k + 9, dy || NOW), b = by && k ? (life.born && life.died && last === dy ? turned(life.born, life.died) : last - by) : null, a = by && k ? Math.max(0, Math.min(life.born ? turned(life.born, k + '-01-01') : k - by, b)) : null, age = a === null || dy && k > dy || b < 1 ? '' : a === 0 ? 'Up to age ' + b : a === b ? 'Aged ' + a : 'Aged ' + a + ' to ' + b;
    return '<section class="dec"><h3>' + (k ? k + 's' : 'No date') + (age ? '<small>' + age + '</small>' : '') + '</h3><div>' + list(x) + '</div></section>';
  }).join('')) + '</section>';
}
const wall = l => '<div class="wl">' + l.map(k => photo(k, ar => Math.ceil(300 * ar) + 'px', 1)).join('') + '</div>';

/* ---------- The page ---------- */
/* What was opened on each person's page stays open when the reader comes back to it. */
const FOLD = 15; // from this many moments, only the main ones show at first
const KEPT = new Map(); let every = [], opened = new Set(), on = null;
const head = (k, t) => '<h2 id="' + k + '" tabindex="-1">' + t + '</h2>', nameOf = d => ($('.wh', d.closest('.mo') || d)?.textContent || '') + '|' + $('summary', d).textContent;
/* Land just under the menu, which stays at the top on a computer. */
const landOn = k => { const h = $('#' + k, main), top = $('.top'); h.focus({ preventScroll: true }); if (beside()) { main.scrollTop += h.getBoundingClientRect().top - main.getBoundingClientRect().top - 24; return; } scrollTo(0, h.getBoundingClientRect().top + scrollY - (getComputedStyle(top).position === 'sticky' ? top.offsetHeight : 0) - 24); };
/* On a computer the family stays in view beside the life. If it is taller than the screen, it moves up until its last line shows, so nothing is out of reach. */
function fit() { const c = $('.pp .col2', main); if (c) c.style.setProperty('--up', Math.min((beside() ? 0 : $('.top').offsetHeight) + 24, (beside() ? main.clientHeight : innerHeight) - c.offsetHeight - 24) + 'px'); }
const grown = new ResizeObserver(() => { fit(); ties(); }); addEventListener('resize', fit);
function draw(p) {
  const life = lifeOf(p), { l, docs, loose, all } = life, lead = life.lead = leadOf(p, life), alone = l.findIndex(m => m.photo && m.photo === lead), films = p.hear || [], me = p === READER, tree = me ? mine(p) : '', him = me ? 'you' : { m: 'him', f: 'her' }[sex(p)] || 'them', ofMe = k => F.pictures[k].of?.includes(p.id);
  if (alone >= 0) l.splice(alone, 1); // it is at the top already, and has nothing else to say
  const long = l.length >= FOLD || all.length > 5 || docs.length > 5, whole = l.length < FOLD || opened.has('life'); life.brief = !whole; // a short life shows everything at once
  const toggle = (k, more, less) => '<button class="btn" data-open="' + k + '" aria-expanded="' + opened.has(k) + '">' + (opened.has(k) ? less : more) + '</button>', back = l.length >= FOLD && whole ? '<button class="btn" data-open="life" aria-expanded="true">Show the main moments</button>' : '';
  const lived = line(p, life, whole ? l : mainOf(l, 10), back) + (l.length < FOLD ? '' : toggle('life', 'Show all ' + l.length + ' moments', 'Show the main moments'));
  let photos = '', papers = ''; const total = all.length + films.length, count = [all.length && count1(all.length, 'photo'), films.length && count1(films.length, 'recording')].filter(Boolean).join(' and '), sorted = [...docs].sort((x, y) => (x.year || 9999) - (y.year || 9999));
  if (!long) { // what the line could not hold
    const left = loose.pics.filter(k => k !== lead); if (left.length) photos = '<section>' + head('pictures', 'More pictures') + wall(left) + '</section>';
    if (loose.recs.length) papers = '<section>' + head('records', 'Other papers that name ' + him) + '<div class="paps">' + loose.recs.map(paper).join('') + '</div></section>';
  } else {
    /* The few photos and papers on show are ones the line has not already used, if there are enough. */
    const of = all.filter(ofMe), at = all.filter(k => !ofMe(k)), seen = new Set([lead, ...[...lived.matchAll(/data-see="([^"]+)"/g)].map(m => m[1])]), pool = [...new Set([...of, ...at.filter(k => !maps(F.pictures[k])), ...at])].filter(k => k !== lead), few = [...pool.filter(k => !seen.has(k)), ...pool.filter(k => seen.has(k))].slice(0, 4), both = of.length && at.length;
    if (pool.length || films.length) photos = '<section>' + head('pictures', 'Photos') + (opened.has('photos') ? films.map(hearing).join('') + (both ? '<h3>Of ' + (me ? 'you' : esc(first(p))) + '</h3>' : '') + (of.length ? wall(of) : '') + (both ? '<h3>Places and things in ' + his(p) + ' life</h3>' : '') + (at.length ? wall(at) : '') : few.length ? '<div class="few">' + few.map(k => photo(k, () => '(min-width:1000px) 420px, 60vw', 1)).join('') + '</div>' : '') + (total > few.length + (lead ? 1 : 0) || opened.has('photos') ? toggle('photos', 'See all ' + count, 'Show fewer photos') : '') + '</section>';
    const shown = d => lived.includes('class="scan" href="#/records/' + d.id + '"'), some = [...sorted.filter(d => d.img && !shown(d)), ...sorted.filter(d => d.img && shown(d)), ...sorted.filter(d => !d.img)].slice(0, 4);
    if (docs.length) papers = '<section>' + head('records', 'Papers that name ' + him) + '<div class="paps">' + sorted.filter(d => opened.has('papers') || docs.length < 5 || some.includes(d)).map(paper).join('') + '</div>' + (docs.length < 5 ? '' : toggle('papers', 'See all ' + docs.length + ' papers', 'Show fewer papers')) + '</section>';
  }
  every = [...new Set([lead, ...[...all].sort((x, y) => (ys(F.pictures[x].title).at(-1) || 9999) - (ys(F.pictures[y].title).at(-1) || 9999))])].filter(Boolean); // the arrows go through every photo, not only the ones on show
  const leap = long && (photos || papers) ? '<p class="leap">' + (photos ? '<button data-to="pictures">' + PICS + '<span>' + count + '</span></button>' : '') + (papers ? '<button data-to="records">' + PAGES1 + '<span>' + count1(docs.length, 'paper') + '</span></button>' : '') + '</p>' : '';
  const top = '<div class="hs">' + heading(p) + doubts(p) + '</div>', rest = '<div class="hw">' + words(p) + leap + saga(p) + '</div>', none = lead && !all.some(ofMe) ? ' We don’t have a photo of ' + (me ? 'you' : esc(first(p))) + ' yet.' : '';
  main.innerHTML = '<div class="pp' + (lead || tree ? '' : ' plain1') + (me ? ' own' : '') + '">' + (lead || tree ? '<header class="hd">' + top + '<div class="pic0">' + (lead ? photo(lead, () => '(min-width:1000px) 480px, 100vw', 1, '', none) : tree) + '</div>' + rest + '</header>' : '') + '<div class="cols">' + (lead || tree ? '' : '<header class="hd">' + top + rest + '</header>') + '<div class="col1"><div>' + lived + '</div>' + photos + papers + times(p) + '</div><aside class="col2"><div class="kin2">' + (me ? lead ? tree : '' : around(p) + joinedTo(p)) + '</div><div class="aft">' + asks(p) + goes(p) + '</div></aside></div></div>';
  grown.disconnect(); grown.observe($('.pp .col2', main)); if (tree) { grown.observe($('.mytree .kt', main)); ties(); }
  // The card beside a chart links to "pictures" and "records". On a short page those are on the line.
  for (const k of ['records', 'pictures']) if (!$('#' + k, main)) $('.life', main)?.insertAdjacentHTML('beforebegin', '<span id="' + k + '"></span>');
}

/* ---------- Looking closely: the photo fills the screen, over the page ---------- */
const box = document.createElement('dialog'); box.id = 'look'; box.setAttribute('aria-label', 'Photo'); document.body.append(box); let row = [], n = 0, from = null;
function frame() { box.innerHTML = '<button class="shut" aria-label="Close">' + X + '</button><div class="lk"></div><div class="tell" aria-live="polite"></div>' + (row.length > 1 ? '<button class="prev" aria-label="Previous photo">' + LEFT + '</button><button class="nxt" aria-label="Next photo">' + RIGHT + '</button><p class="of1"></p>' : ''); }
function look(i) {
  n = (i + row.length) % row.length; const x = F.pictures[row[n]];
  $('.lk', box).innerHTML = '<img ' + picture('pictures', x.file, x.w, x.h, () => '100vw', true) + ' alt="' + esc(x.title) + '" style="--w:' + x.w + 'px">'; if (row.length > 1) $('.of1', box).textContent = (n + 1) + ' of ' + row.length;
  $('.tell', box).innerHTML = '<p><b>' + esc(x.title) + '.</b> ' + esc(x.text) + '</p><p>' + by(x).replace(/<\/?small>/g, '').replace(/^[a-z]/, c => c.toUpperCase()) + '</p>' + (x.film ? '<p><a class="btn" href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">Watch online, ' + esc(x.film) + '</a></p>' : '');
}
/* Back closes the photo and stays on the page. Close and Escape take the same step back, so Back never has to be pressed twice. */
let held = false; const lift = k => { frame(); look(row.indexOf(k)); box.showModal(); history.pushState({ photo: 1 }, ''); held = true; };
addEventListener('popstate', () => { if (held) { held = false; box.close(); } });
let swiped = false; box.addEventListener('click', e => { if (swiped) return; if (e.target.closest('.prev')) look(n - 1); else if (e.target.closest('.nxt')) look(n + 1); else if (e.target.closest('.shut') || !e.target.closest('img,.tell')) box.close(); });
box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') look(n + 1); if (e.key === 'ArrowLeft') look(n - 1); });
box.addEventListener('close', () => { if (held) { held = false; history.back(); } const k = from?.dataset.see; (from?.isConnected ? from : $('[data-see="' + k + '"]', main))?.focus({ preventScroll: true }); });
/* A swipe with one finger goes to the next photo. Two fingers, or a photo already made bigger, are left to the browser. */
let sx = 0, touch = 0; box.addEventListener('pointerdown', e => { touch = e.isPrimary ? 1 : 2; if (e.isPrimary) sx = e.clientX; }); box.addEventListener('pointerup', e => { if (touch === 1 && row.length > 1 && e.pointerType !== 'mouse' && !(visualViewport?.scale > 1.05) && !e.target.closest('button,.tell') && Math.abs(e.clientX - sx) > 50) { swiped = true; setTimeout(() => { swiped = false; }); look(n + (e.clientX < sx ? 1 : -1)); } });

main.addEventListener('click', e => {
  const s = e.target.closest('[data-see]'), to = e.target.closest('.pp [data-to]'), o = e.target.closest('.pp [data-open]');
  if (to) landOn(to.dataset.to);
  if (o) { const k = o.dataset.open; opened.has(k) ? opened.delete(k) : opened.add(k); const was = new Set($$('details[open]', main).map(nameOf)); draw(P.get(on)); $$('details', main).forEach(d => { if (was.has(nameOf(d))) d.open = true; }); landOn({ photos: 'pictures', papers: 'records' }[k] || k); }
  if (s) { from = s; row = every; lift(s.dataset.see); }
});
return p => { opened = KEPT.get(p.id) || new Set(); KEPT.set(p.id, opened); on = p.id; draw(p); };
})();
