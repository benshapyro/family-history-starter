'use strict';
/* The menus and controls around a page, side panels, and reading pages. */
/* ---------- Menus and controls ---------- */
const ALL_TABS = [['family', 'Family'], ['tree', 'Tree'], ['fan', 'Fan chart'], ['time', 'Lifelines'], ['places', 'Places'], ['records', 'Records'], ['stories', 'Stories'], ['research', READER === KEEPER ? 'Research' : 'How sure are we?']];
/* The build leaves out pages that are switched off in the settings, and pages with nothing on them yet. The menu at the bottom of a phone has room for the charts and one more. */
const TABS = ALL_TABS.filter(([k]) => !F.meta.pages || F.meta.pages.includes(k)), OFF = new Set(ALL_TABS.map(t => t[0]).filter(k => !TABS.some(t => t[0] === k))), VIEWS = TABS.filter(([k]) => ['family', 'tree', 'fan', 'time'].includes(k)), DOCK = ['family', ['stories', 'records', 'places'].find(k => !OFF.has(k))].filter(Boolean);
const BLURB = { family: [AWAY_FROM_HOME ? 'The tree from ' + (ROOT.short || ROOT.name) : ROOT !== READER ? callName(ROOT) + '’s family, which you married into' : 'Your family', 'Each dot is a person. ' + (ROOT === READER ? 'You are' : YOU + ' is') + ' in the centre, and each ring is one generation further back.' + (START !== READER && !AWAY_FROM_HOME && !hasParents(READER) ? ' Your own family isn’t here yet.' : '')], tree: ['Family tree', 'A few generations at a time. Press a button at the edge to follow that line further back.'], fan: ['Fan chart', 'Deeper colour means better proven. Press a button at the edge to follow that line further back.'], time: ['Lifelines', 'Each line is one life, from birth to death.'], places: ['Places', 'Where records put the family. Choose a country, an area or a town, or press play to watch people move. They stay at their last known place until the next record, which can be years later.'] };
const ICON = { family: 'M12 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6M6 15a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M18 15a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M12 10v2.5M6 15v-1.5q0-1 1-1h10q1 0 1 1V15', stories: 'M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13', records: 'M7 4h7l4 4v12H7zM14 4v4h4M10 12h5M10 15.5h5', places: 'M12 21c4.500-4.800 7-8.300 7-11.300a7 7 0 0 0-14 0C5 12.700 7.500 16.200 12 21zM12 7.200a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5', more: 'M5 7h14M5 12h14M5 17h14' };
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';
let HIST = '';
function history1() { if (HIST) return HIST; const n = 60, w = (NOW - FIRST) / n, v = Array.from({ length: n + 1 }, (_, i) => F.people.filter(p => { const l = LIFE.get(p.id), y = FIRST + i * w; return l && l.a <= y && l.b >= y; }).length), m = Math.max(1, ...v); return HIST = '<svg class="hist" viewBox="0 0 60 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 10L' + v.map((x, i) => i + ' ' + (10 - x / m * 9.5).toFixed(2)).join('L') + 'L60 10Z"/></svg>'; }
function navHtml(v) {
  const tab = { person: 'family', people: 'family', timeline: 'time', pictures: 'records' }[v] || v, menu = l => l.map(([k, t]) => '<a href="#/' + k + '"' + (k === tab ? ' aria-current="page"' : '') + '>' + t + '</a>').join('');
  const chart = VIEWS.some(x => x[0] === tab), icon = k => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[k] + '"/></svg>';
  return { nav: menu(TABS), views: VIEWS.length > 1 ? menu(VIEWS) : '', dock: DOCK.map(k => '<a href="#/' + k + '"' + ((k === 'family' ? chart : k === tab) ? ' aria-current="page"' : '') + '>' + icon(k) + TABS.find(x => x[0] === k)[1] + '</a>').join('') + '<button' + (!chart && !DOCK.includes(tab) ? ' aria-current="page"' : '') + '>' + icon('more') + 'More</button>' };
}
function footHtml(view) {
  const have = new Set(F.people.filter(p => shown(p)).map(p => p.line)), n = count(view), g = GROUPS.find(x => x.id === S.group), lines = Object.entries(LINES).filter(([k]) => have.has(k)).map(([k, v]) => '<li>' + dot(k) + esc(v) + '</li>').join(''), maybes = F.people.some(p => role(p) === 'possible' && !inTree(p));
  const chip = g ? '<button class="chip clr" aria-label="Stop showing only ' + esc(g.title) + '">' + esc(g.title) + ' ✕</button>' : '';
  return '<div class="intro"><h1>' + esc(BLURB[view][0]) + '</h1><p>' + BLURB[view][1] + '</p></div><div class="brief">' + (g ? chip : view === 'family' && ROOT !== READER ? '<b>' + esc(BLURB.family[0]) + '</b>' : '') + '<ul class="legend' + (g || view === 'places' || view === 'family' && ROOT !== READER ? ' roomy' : '') + '">' + lines + '</ul><button id="opt" aria-expanded="false" aria-controls="opts"><span class="ph">Options</span><span class="wd">' + (view === 'fan' ? 'Options' : S.all ? 'Showing everyone' : 'Ancestors only') + '</span></button></div>' + (view === 'family' || view === 'places' ? '<div class="play"><button id="go" aria-label="Play the years">' + PLAY + '</button><div class="dial"><b id="yr">Play the years</b><small id="live"></small><button id="ally" hidden>Show all years</button>' + history1() + '<input id="yrs" type="range" aria-label="Year" min="' + FIRST + '" max="' + NOW + '" value="' + NOW + '"></div></div>' : '') +
    '<div class="opts" id="opts"><ul class="legend">' + lines + '</ul>' + (view === 'fan' ? '' : '<div class="seg2" role="group" aria-label="Who to show"><button data-all="" aria-pressed="' + !S.all + '">Ancestors only</button><button data-all="1" aria-pressed="' + S.all + '">Everyone</button></div>') +
    (maybes ? '<label class="tick"><input id="mb" type="checkbox"' + (S.maybe ? ' checked' : '') + '> Show possible links</label>' : '') + chip + '<span class="muted" id="n">' + count1(n, 'person', 'people') + '</span>' + (view === 'places' ? '' : '<a class="aslist" href="#/' + (view === 'time' ? 'timeline">List of events' : 'people">See as a list') + '</a>') + '<p class="how">' + BLURB[view][1] + '</p></div>';
}

const main = document.getElementById('main');
const count1 = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
const famLi = (x, sub) => x ? '<li>' + link(x) + '<small>' + sub + ', ' + esc(listYears(x.years)) + '</small></li>' : '';
const maybeOf = p => ['father', 'mother'].filter(k => !p[k] && p.maybe?.[k]).map(k => [k, P.get(p.maybe[k])]);

function familyList(p) {
  const kids = (KIDS.get(p.id) || []).slice().sort((a, b) => bornAbout(a) - bornAbout(b)), sibs = [...siblings(p)].sort((a, b) => bornAbout(a) - bornAbout(b)), w = x => ({ m: ['Husband', 'Brother', 'Son'], f: ['Wife', 'Sister', 'Daughter'] }[sex(x)] || ['Married', 'Brother or sister', 'Child']);
  const half = x => p.father && p.mother && x.father && x.mother && (p.father !== x.father || p.mother !== x.mother);
  return '<ul>' + famLi(P.get(p.father), 'Father') + famLi(P.get(p.mother), 'Mother') + maybeOf(p).map(([k, q]) => famLi(q, 'Possible ' + k)).join('') + (p.spouse || []).map(s => famLi(P.get(s), w(P.get(s))[0])).join('') + sibs.map(s => famLi(s, unsure(p, s) ? 'Possible ' + w(s)[1].toLowerCase() : half(s) ? 'Half-' + w(s)[1].toLowerCase() : w(s)[1])).join('') + kids.map(k => famLi(k, w(k)[2])).join('') + (MAYBE_KIDS.get(p.id) || []).map(k => famLi(k, 'Possible ' + w(k)[2].toLowerCase())).join('') + '</ul>';
}

/* The chain of parents that joins someone to the centre, with its weakest step. */
const rankOf = s => RANK[s.conf] - (s.child.frail || 0) * .4; // frail: the least certain of several equally graded steps
const BEST = new Map(); // the best-proved line to each ancestor: strongest weakest step, then fewest doubtful steps, then shortest
function climb(n) {
  const ups = []; let x = READER;
  for (const bit of n.toString(2).slice(1)) { const k = bit === '1' ? 'mother' : 'father', q = P.get(x[k] || x.maybe?.[k]); ups.push({ child: x, up: q, k, conf: x[k] ? x[k + 'Link'] || x.parentLink || q.link : 'Possible' }); x = q; }
  return { ups, low: Math.min(...ups.map(s => RANK[s.conf])), soft: ups.filter(s => s.conf !== 'Confirmed').length };
}
function steps(p) {
  const { base, out } = MINE.aside(p);
  if (!BEST.has(base.id)) BEST.set(base.id, MINE.SPOTS.get(base.id).map(s => climb(s.n)).reduce((m, r) => !m || r.low > m.low || (r.low === m.low && (r.soft < m.soft || (r.soft === m.soft && r.ups.length < m.ups.length))) ? r : m, null).ups);
  const ups = BEST.get(base.id);
  return { out, base, ups, weak: ups.reduce((m, s) => !m || rankOf(s) < rankOf(m) ? s : m, null) };
}
/* Every step between two people, one under the other. */
const pathOf = (a, k, page) => { const to = x => '<a href="#/' + page + '/' + x.id + '">' + esc(x.name) + '</a>'; return '<ol class="path"><li>' + to(a) + '</li>' + k.steps.map(s => '<li' + (s === k.weak && s.conf !== 'Confirmed' ? ' class="weak"' : '') + '><small>' + esc(s.word) + ' ' + badge(s.conf) + '</small>' + to(s.b) + '</li>').join('') + '</ol>'; };
/* What the reader calls someone, with a way to see the steps when the words cannot say it all. */
const called = p => esc(relates(p)) + (relates(p) === 'Related by marriage' ? ' · <a href="#/family/' + READER.id + '/' + p.id + '">See how</a>' : '');
const fromHere = p => p === ROOT ? '' : '<a class="btn" href="' + address(p === START || p === READER ? null : p) + '#/family">' + (p === START || p === READER ? 'Back to my tree' : 'See the tree from here') + '</a>';
const possible = p => KEPT.role(p) === 'possible', KEEPING = READER === KEEPER; // the research to-do list and open questions are for whoever runs the site
function related(p) {
  if (p === READER) return '';
  if (!MINE.role(p)) { const k = kin(READER, p); return '<section><h2>How they’re related</h2><p>' + esc(relates(p)) + '</p>' + (k ? pathOf(READER, k, 'person') : '') + '</section>'; }
  const { out, base, ups, weak } = steps(p), sideWord = (x, by) => siblings(x).includes(by) ? kinWord(1, 1, x) : childOf(x, by) ? kinWord(0, 1, x) : wife(x); let h = '<section><h2>How they’re related</h2><p>' + esc(relates(p)) + '</p>';
  const twice = (MINE.SPOTS.get(p.id) || []).length; if (twice > 1) h += '<p class="muted">You descend from them in ' + twice + ' ways, because some of their descendants married each other.' + (ups.length > MINE.spot(base).n.toString(2).length - 1 ? ' This is the best-proved line. A shorter one is less certain.' : '') + '</p>';
  if (ups.length < 2 && base === p) return h + '</section>';
  return h + '<ol class="path"><li>' + link(READER) + '</li>' + ups.map(s => '<li' + (s === weak && s.conf !== 'Confirmed' ? ' class="weak"' : '') + '><small>' + s.k + ' ' + badge(s.conf) + '</small>' + link(s.up) + '</li>').join('') + out.map((x, i) => '<li><small>' + sideWord(x, i ? out[i - 1] : base) + ' ' + badge(x.link) + '</small>' + link(x) + '</li>').join('') + '</ol>' +
    (!weak ? '' : '<p class="muted">' + (base !== p && RANK[p.link] < RANK[weak.conf] ? 'Weakest step: the last one, to ' + esc(p.name) + '. It is graded ' + esc(p.link) + '.' : weak.conf === 'Confirmed' ? 'Every step is confirmed.' : 'Weakest step: that ' + esc(weak.up.name) + ' was the ' + weak.k + ' of ' + esc(weak.child.name) + '. The whole line is only as sure as this.') + '</p>') + '</section>';
}
const by = x => '<small>' + (x.by ? esc(x.by) + ', ' : '') + (x.lurl && /^CC/.test(x.lic) ? '<a href="' + esc(x.lurl) + '" target="_blank" rel="noopener noreferrer">' + esc(x.lic) + '</a>' : x.lic === 'No restrictions' ? 'no known copyright' : x.lic === 'Made for this example' ? 'made for this example' : /^Kept here/.test(x.lic) ? 'kept here for the family' : /probably out of copyright/.test(x.lic) ? (x.by ? 'p' : 'P') + 'robably out of copyright' : (x.by ? 'o' : 'O') + 'ut of copyright') + '.' + (x.url ? ' <a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">Where it came from</a>' : '') + '</small>';
/* The build makes smaller copies of each picture. "sizes" says how wide it is shown, and the browser picks the smallest copy that is still sharp on that screen. */
const STEPS_W = [240, 360, 540, 800, 1200, 1600], round1 = n => Math.ceil(n);
// From disk, on a computer, the original opens faster than a smaller copy when it fills the page.
const picture = (folder, f, w, h, sizes, whole) => { const l = !(whole && location.protocol === 'file:' && innerWidth > 900) && F.meta.small ? STEPS_W.filter(s => s < w * .9) : [], to = 'small/' + folder + '/' + f.replace(/\.\w+$/, ''); return 'decoding="async" src="' + folder + '/' + f + '"' + (l.length ? ' srcset="' + l.map(s => to + '-' + s + '.' + F.meta.small + ' ' + s + 'w').join(', ') + ', ' + folder + '/' + f + ' ' + w + 'w" sizes="' + sizes(w / h, w) + '"' : ''); };
/* Boxes that are filled: the picture must cover the box's width and its height. The first width is for screens of 1000 and up. */
const filling = (big, small, tall) => ar => '(min-width:1000px) max(' + big + 'px, ' + round1(tall * ar) + 'px), max(' + small + ', ' + round1(tall * ar) + 'px)';
const whole1 = tall => (ar, w) => 'min(' + w + 'px, ' + round1(tall * ar) + 'px, 100vw)';
const fig = (k, size = filling(370, '100vw', 200)) => { const x = F.pictures[k]; return '<figure><a ' + (x.film ? 'class="film' + (x.h > x.w ? ' tall' : '') + '" href="' + esc(x.url) + '" rel="noopener noreferrer"' : 'href="pictures/' + x.file + '"') + ' target="_blank"><img ' + picture('pictures', x.file, x.w, x.h, size) + ' width="' + x.w + '" height="' + x.h + '" alt="' + esc(x.title) + '" loading="lazy" style="aspect-ratio:' + x.w + '/' + x.h + (x.pos ? ';object-position:50% ' + x.pos + '%' : '') + '">' + (x.film ? '<span>▶ Watch online, ' + esc(x.film) + '</span>' : '') + '</a><figcaption><b>' + esc(x.title) + '.</b> ' + esc(x.text) + ' ' + by(x) + '</figcaption></figure>'; };
const figs = l => '<div class="figs">' + l.map(k => fig(k)).join('') + '</div>', picsOf = (test, most = 8) => Object.keys(F.pictures).filter(k => test(F.pictures[k])).slice(0, most);
// How wide a thumbnail is: two to a row on most phones, one on the smallest.
const thumbW = ar => { const x = ar > 3.2 ? 0 : round1(118 * ar); return '(min-width:1000px) max(186px, ' + x + 'px), (max-width:346px) max(100vw, ' + x + 'px), (max-width:510px) max(50vw - 23px, ' + x + 'px), max(215px, ' + x + 'px)'; };
const thumbs = l => '<div class="thumbs">' + l.map(a => '<a href="#/records/' + a.id + '">' + (a.img ? '<img' + (a.img[a.cover || 0][1] / a.img[a.cover || 0][2] > 3.2 ? ' class="strip1"' : '') + ' ' + picture('scans', ...a.img[a.cover || 0].slice(0, 3), thumbW) + ' alt="" loading="lazy"' + (a.pos ? ' style="object-position:50% ' + a.pos + '%"' : '') + '>' : '<span class="paper">' + esc(a.type) + '</span>') + '<b>' + esc(a.title) + '</b><small>' + esc(a.hyp ? 'A lead, not proof' : a.date) + '</small></a>').join('') + '</div>';
const recordsOf = p => F.artifacts.filter(a => a.people.includes(p.id));

/* A long page shows its first part at once. The rest follows in small helpings, so the page can be read and scrolled straight away. */
let pouring = null;
function pour(first, rest, done = () => {}, into = main) {
  into.innerHTML = first; let i = 0, most = 6; const me = pouring = { all() { if (pouring !== me) return; pouring = null; into.insertAdjacentHTML('beforeend', rest.slice(i).join('')); done(); } };
  const step = () => { if (pouring !== me) return; const t = performance.now(); do into.insertAdjacentHTML('beforeend', rest[i++]); while (i < rest.length && performance.now() - t < most); most *= 3; if (i < rest.length) setTimeout(step); else { pouring = null; done(); } };
  if (rest.length) requestAnimationFrame(() => setTimeout(step)); else me.all();
}

/* ---------- Side panels ---------- */
/* The card beside a chart. Everyone's has the same order, and anything not known is left out: who they are, the facts, a sentence or two, up to three pictures, a story, the buttons. */
/* A date as the card shows it: the year alone, keeping "about", "by" and "after" where they matter. */
function yearOf(d, full) {
  if (!d) return ''; if (/unknown/.test(d)) return 'year unknown';
  const y = d.match(/\b\d{3,4}\b/g); if (!y) return d;
  if (full && /^\d{1,2} \w+ \d{4}$/.test(d)) return d;
  const q = (d.match(/^(about|by|before|after|late|early|mid)\b/i) || [''])[0].toLowerCase(), month = /January|February|March|April|May|June|July|August|September|October|November|December|–/.test(d);
  if (y.length > 1) return d[0].toLowerCase() + d.slice(1);
  return !q || (month && q === 'about') ? y[0] : month && q === 'before' ? 'by ' + y[0] : month && q === 'after' ? d[0].toLowerCase() + d.slice(1) : q + ' ' + y[0];
}
const AGED = /\baged ((?:about |under )?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)(?: or \d+)?(?: (?:days|weeks|months))?)|\bwidow(?:er)? of (\d+)|\bin (?:his|her) (\d+)(?:st|nd|rd|th) year/, exactly = d => /^\d{1,2} [A-Z]\w+ \d{4}$/.test(d || '');
/* The age a record gives, or the one that two exact dates give. */
function ageAt(birth, end) {
  if (birth && end && /^Born/.test(birth.label) && /^Died/.test(end.label) && exactly(birth.date) && exactly(end.date)) { const [a, b] = [birth.sort, end.sort].map(s => s.split('-').map(Number)), n = b[0] - a[0] - (b[1] < a[1] || (b[1] === a[1] && b[2] < a[2]) ? 1 : 0); if (n > 1) return 'aged ' + n; }
  const m = end?.label.match(AGED); return m ? 'aged ' + (m[1] || m[2] || m[3] - 1) : /as a child|as a boy|as a girl/.test(end?.label) ? end.label.match(/as a (child|boy|girl)/)[0] : /infan(cy|t)/.test(end?.label) ? 'as a baby' : '';
}
const at1 = f => f?.place ? town(f.place).replace(/( South Eastern)? district$/, '').replace(/ South Eastern$/, '') : '';
/* The rows: birth, marriages and death, each named for the record we have. Someone with none of those gets "Recorded" or "Named". */
function rowsOf(p) {
  const pick = (...tests) => { for (const t of tests) { const l = p.facts.filter(f => t.test(f.label)).sort((a, b) => RANK[b.conf] - RANK[a.conf] || a.sort.localeCompare(b.sort)); if (l.length) return l[0]; } };
  const dated = f => (/probably/.test(f.date) && !/probably/.test(yearOf(f.date)) ? 'probably ' : '') + yearOf(f.date), maybe = f => f.conf === 'Unconfirmed' ? 'family story' : RANK[f.conf] < 2 ? 'possibly' : /probably/.test(f.label) ? 'probably' : '', rows = [], y = p.years, cut = y.split(' – ');
  const birth = pick(/^Born/, /^Birth registered/, /^Baptised/), end = pick(/^Died/, /^Death registered/, /^Buried/), weds = p.facts.filter(f => /^(Married|Marriage bond)/.test(f.label)).sort((a, b) => a.sort.localeCompare(b.sort)), bond = !weds.length && pick(/^(Marriage|Banns)/), alone = /^(living|named|queen)/.test(y);
  const born = birth ? null : y.match(/^born ((?:before |after |about |by )*\d{3,4}(?: to \d{4})?)/) || (cut[1] && cut[0].match(/^((?:perhaps |about |by |after )*\d{3,4})$/)) || y.match(/^((?:about )?\d{4}), dead/);
  if (birth) rows.push([/^Bapt/.test(birth.label) ? 'Baptised' : 'Born', yearOf((birth.label.match(/^Born (\d{1,2} [A-Z]\w+ \d{4})/) || [0, birth.date])[1], p.alive), at1(birth), maybe(birth)]); else if (born) rows.push(['Born', born[1]]);
  for (const f of weds.slice(0, 2)) { const bonded = /bond/.test(f.label), said = f.label.replace(/^Marriage bond with (a )?|^Married (a second time, to |again, to |to )?/, '').split(/,|;| at | in (?=[A-Z])/)[0], who = /^(Marri|at |in |by |before |after |about |twice)/.test(said) ? '' : said; rows.push(['Married', dated(f), at1(f), maybe(f) || (bonded ? 'marriage bond' : ''), who]); }
  if (bond) rows.push([/agreed/.test(bond.label) ? 'Betrothed' : 'Married', yearOf(bond.date), at1(bond)]); else if (!weds.length) { const m = y.match(/\bmarried ((?:about )?\d{3,4})/); if (m) rows.push(['Married', m[1]]); }
  const gone = end ? null : y.match(/\b(?:died|dead|killed)(?: in \w+,)? ((?:before |after |about |by |autumn )*(?:[A-Z][a-z]+ )?\d{3,4}(?: or \d{4})?)/) || (cut[1] && (!alone || /^(before|by) /.test(cut[1])) && cut[1].match(/^((?:probably |perhaps |about |before |by )*(?:[A-Z][a-z]+ )?\d{3,4}(?: or \d{4})?)\??$/));
  if (end) rows.push([/^Bur/.test(end.label) ? 'Buried' : 'Died', yearOf(end.date), at1(end), [maybe(end), ageAt(birth, end)].filter(Boolean).join(', ')]); else if (gone) rows.push(['Died', gone[1].replace(/^(by |before |after )(.*)$/, (_, q, d) => yearOf(q + d)).replace(/^[A-Z][a-z]+ (?=\d)/, '')]);
  // Otherwise, when they were seen: the first and last years with a record of them, leaving out papers written after their time.
  const used = new Set([birth, ...weds, bond]), nums = y.match(/\b\d{3,4}\b/g), most = alone || / after /.test(y) ? Math.max(...nums || [0]) : /^(born|baptised|about|by|perhaps|\d)/.test(y) ? 9999 : Math.max(...nums || [0]);
  const when = f => +(f.date.match(/\b\d{3,4}\b/g) || []).at(-1), seen = p.facts.filter(f => !used.has(f) && !/^(Had died|Named as (dead|the late))/.test(f.label) && when(f) && when(f) <= most).sort((a, b) => when(a) - when(b)), last = seen.at(-1);
  if (!p.alive && !end && !gone && last && (birth || born || weds.length || !/^dates unknown/.test(y))) { const to = alone && /^\d{3,4}$/.test(cut[1]) ? +cut[1] : when(last); rows.push(['Recorded', when(seen[0]) < to && !birth && !weds.length ? when(seen[0]) + ', ' + to : '' + to, at1(seen.filter(f => f.place && when(f) === to)[0])]); }
  if (!rows.length && !p.alive) { const f = pick(/^Named (as|in|with|by)/); if (f && !(nums || /\d{4}s|reign/.test(y))) rows.push(['Named', /\b\d{3,4}\b/.test(f.date) ? yearOf(f.date) : '', '', f.label.replace(/^Named /, '').replace(/,.*$/, '')]); }
  return rows.filter(r => r.slice(1).some(Boolean));
}
/* A short life, read down the years: the year on the left, then what happened as a sentence. */
const inAt = w => (/ (Abbey|Castle|Cemetery)$/.test(w) ? ' at ' : ' in ') + w;
const factRows = l => l.length ? '<ol class="known' + (l.some(r => r[1]) ? '' : ' undated') + '">' + l.map(([k, when, where, extra, who]) => {
  // A doubt goes with what is doubted: "probably" above the year, "Possibly" before what happened.
  const day = (when || '').match(/^(\d{1,2} [A-Z]\w+) (\d{4})$/), more = (extra || '').split(', '), doubt = more.find(x => /^(possibly|probably)$/.test(x)), bond = more.includes('marriage bond'), rest = more.filter(x => x && x !== doubt && x !== 'marriage bond').join(', '), verb = bond ? 'Marriage bond with' : k, [, unsure, year] = (day ? day[2] : when || '').match(/^((?:perhaps |probably |before |after |about |by )*)(.*)$/);
  return '<li><time>' + (unsure ? '<small>' + unsure.trim() + '</small> ' : '') + esc(year) + '</time><p>' + (doubt ? doubt[0].toUpperCase() + doubt.slice(1) + ' ' + verb[0].toLowerCase() + verb.slice(1) : verb) + (who ? ' ' + esc(who) : '') + (day ? ' on ' + day[1] : '') + (where ? esc(inAt(where)) : '') + (rest ? k === 'Named' ? ' ' + esc(rest) : '<small>, ' + (rest === 'family story' ? 'by family story' : esc(rest)) + '</small>' : '') + '</p></li>';
}).join('') + '</ol>' : '';
/* Up to three pictures: things that are theirs (a gravestone, a portrait), then where they lived, then papers. */
function stripOf(p) {
  const homes = new Set(p.facts.map(f => f.place)), docs = recordsOf(p), pics = Object.values(F.pictures).filter(x => x.people.includes(p.id)), shot = a => a.img[a.shows?.[p.id] ?? (a.cover || 0)], wide = a => shot(a)[1] / shot(a)[2];
  const see = pics.map(x => ({ src: ['pictures', x.file, x.w, x.h], pos: x.pos, at: x.place, cap: x.cap || x.title, own: x.own, rank: (homes.has(x.place) ? 0 : 1) + (/\bmap\b|^A plan/.test(x.title) ? .7 : 0) + x.people.length / 20 })), papers = docs.filter(a => a.img && !a.hyp).map(a => ({ src: ['scans', ...shot(a).slice(0, 3)], pos: a.pos ?? 0, wide: wide(a) > 3.2, cap: a.cap || a.title.replace(/, (about )?\d{3,4}.*$/, ''), own: a.own?.includes(p.id), to: '#/records/' + a.id, rank: (a.people[0] === p.id ? 0 : 1) + (wide(a) > 3.2 ? .6 : 0) + a.people.length / 20 }));
  const by1 = (a, b) => a.rank - b.rank, own = [...see, ...papers].filter(x => x.own).sort(by1), places = see.filter(x => !x.own).sort(by1), rest = papers.filter(x => !x.own).sort(by1), two = [places[0], places.find(x => x.at !== places[0]?.at) || places[1]].filter(Boolean), out = [...own, ...two, ...rest, ...places.filter(x => !two.includes(x))].slice(0, 3);
  return { out, more: docs.length + pics.length - out.length };
}
/* Stories that name them, the one most about them first. */
const storiesOf = p => { const tag = '[[' + p.id + '|', n = c => { const t = c.paras.join(' '); return (t.split(tag).length - 1) / (t.split('[[').length - 1 || 1); }, about = c => n(c) + (c.paras.join(' ').split('[[')[1]?.startsWith(p.id + '|') ? .15 : 0); return F.chapters.filter(n).sort((a, b) => about(b) - about(a)); };
/* Pictures and stories arrive just after the family does, so app.js fills this part in when they come. */
function extras(p) {
  if (!F.chapters) return '';
  const { out, more } = stripOf(p), l = storiesOf(p), full = '#/person/' + p.id, wide = out.length === 1 ? 150 : out.length === 2 ? 170 : 112, tall = out.length < 3 ? 100 : 74;
  return (out.length ? '<div class="trio n' + out.length + '">' + out.map(x => '<a href="' + (x.to || full + '/pictures') + '"><img ' + picture(...x.src, ar => 'max(' + wide + 'px, ' + round1(tall * ar) + 'px)') + ' alt=""' + (x.wide ? ' style="object-position:0 50%"' : x.pos != null ? ' style="object-position:50% ' + x.pos + '%"' : '') + '><span>' + esc(x.cap) + '</span></a>').join('') + (more > 0 ? '<a class="rest1" href="' + full + '/records" aria-label="' + count1(more, 'more picture or record', 'more pictures and records') + '">+' + more + '</a>' : '') + '</div>' : more > 0 ? '<p class="saga1"><small>Records</small><a href="' + full + '/records">' + count1(more, 'record') + ', without a picture</a></p>' : '') +
    (l.length ? '<p class="saga1"><small>Story</small><a href="#/stories/' + l[0].id + '">' + esc(l[0].title) + '</a>' + (l.length > 1 ? '<a class="rest1" href="' + full + '" aria-label="' + count1(l.length - 1, 'more story', 'more stories') + '">+' + (l.length - 1) + '</a>' : '') + '</p>' : '');
}
/* "drawn" is true when the chart already names the close family: the list then starts hidden and app.js brings back anyone the chart leaves out. */
const PLAIN_TIE = /^(\S+ was )?\S+’s (brother|sister|son|daughter|wife|husband)\.$/;
const way = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>', WAYS = { map: way('<path d="M12 21c4.5-4.8 7-8.3 7-11.3a7 7 0 0 0-14 0C5 12.7 7.5 16.2 12 21z"/><circle cx="12" cy="9.7" r="2.5"/>'), tree: way('<circle cx="12" cy="5.5" r="2.5"/><circle cx="6" cy="18.5" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M12 8v4M6 16v-4h12v4"/>'), kin: way('<circle cx="6.5" cy="12" r="3"/><circle cx="17.5" cy="12" r="3"/><path d="M9.5 12h5"/>') };
function personPanel(p, drawn) {
  const rows = rowsOf(p), text = p.card ?? p.bio ?? '', [, name, aka] = p.name.match(/^(.*?)(?: \((born .*)\))?$/);
  return '<p class="kick">' + dot(p.line) + '<span>' + called(p) + '</span>' + (p.link === 'Confirmed' ? '' : badge(p.link)) + '</p><h2 class="ttl">' + esc(name) + (aka ? ' <small>' + esc(aka) + '</small>' : '') + '</h2>' + (rows.length ? factRows(rows) : p.alive ? '' : '<p class="lede">' + esc(p.years[0].toUpperCase() + p.years.slice(1)) + '</p>') + (!text || PLAIN_TIE.test(text) ? '' : '<p class="bio">' + esc(text) + '</p>') +
    (KEEPING && possible(p) && p.proof ? '<p class="note1"><b>What would prove it:</b> ' + esc(p.proof) + '</p>' : '') + '<div id="extras" data-p="' + p.id + '">' + extras(p) + '</div>' +
    '<p class="ways">' + (!OFF.has('places') && PLACED.get(p.id).length ? '<a href="#/places/@' + (MAPPED(HOME(p)) ? HOME(p) : PLACED.get(p.id)[0]) + '">' + WAYS.map + 'On the map</a>' : '') + (p === ROOT ? '' : '<a href="' + address(p === START || p === READER ? null : p) + '#/family">' + WAYS.tree + (p === START || p === READER ? 'Back to my tree' : 'Their tree') + '</a>') + '<a href="#/family/' + p.id + '/with">' + WAYS.kin + 'Related to…</a></p>' +
    '<section id="kinfolk"' + (drawn ? ' hidden' : '') + '><h3>' + (drawn ? 'Family not named on the chart' : 'Family') + '</h3><div class="side">' + familyList(p) + '</div></section><p class="go1"><a class="btn dark" href="#/person/' + p.id + '">View full page</a></p>';
}
/* Two people: the answer in a sentence, then every step between them. */
function kinPanel(a, b, k) {
  const first = p => callName(p), other = '<p class="acts"><a class="btn" href="#/family/' + a.id + '/with">Try ' + esc(first(a)) + ' with someone else</a><a class="btn" href="#/family/' + b.id + '/with">Try ' + esc(first(b)) + ' with someone else</a></p>';
  if (!k) return '<h2 class="ttl">No link found</h2><p class="lede">Nothing in the tree joins ' + esc(a.name) + ' and ' + esc(b.name) + '.</p>' + other;
  const back = kin(b, a);
  return '<p class="kick">How ' + (a === READER || b === READER ? 'you’re' : 'they’re') + ' related</p><h2 class="ttl say">' + esc(k.text) + '</h2>' + (k.steps.length > 1 && back && back.text !== k.text && !/joined through/.test(back.text) ? '<p class="lede">' + esc(back.text) + '</p>' : '') +
    pathOf(a, k, 'family') +
    '<p class="muted">' + (k.weak.conf === 'Confirmed' ? 'Every step is confirmed.' : 'The answer is only as sure as its weakest step, which is ' + esc(k.weak.conf) + '.') + '</p>' + other;
}
function placePanel(keys, title) {
  const set = new Set(keys), l = F.people.filter(p => shown(p) && PLACED.get(p.id).some(k => set.has(k))).sort((a, b) => bornAbout(a) - bornAbout(b)), ev = EVENTS.filter(e => set.has(e.place) && e.who.some(shown)), notes = title ? [] : keys.map(k => F.places[k]).filter(p => p.note), seen = picsOf(x => set.has(x.place)).slice(0, 2);
  // Where people came from and went on to: by town within the same county, by county or country beyond it.
  const area = areaOf(keys[0]), far = (from, to) => { const m = new Map(); for (const x of MOVES) if (shown(x.p) && set.has(x[to]) && !set.has(x[from])) { const n = areaOf(x[from]) === area ? town(x[from]) : areaOf(x[from]); m.set(n, (m.get(n) || new Set()).add(x.p.id)); } return [...m].sort((a, b) => b[1].size - a[1].size).slice(0, 6).map(([n, s]) => esc(n) + ' (' + s.size + ')').join(', '); }, came = far('a', 'b'), went = far('b', 'a');
  return '<h2 class="ttl">' + esc(title || town(keys[0])) + '</h2><p class="lede">' + (title ? count1(keys.length, 'place', 'places') + ' on the map' : esc(place(keys[0])) + (keys.length > 1 ? ', with ' + esc(keys.slice(1).map(town).join(', ')) : '')) + '</p>' + notes.map(p => '<p class="muted">' + (keys.length > 1 ? '<b>' + esc(p.name.split(',')[0]) + '.</b> ' : '') + esc(p.note) + '</p>').join('') + (seen.length ? figs(seen) : '') +
    (came || went ? '<dl class="moved">' + (came ? '<dt>Came from</dt><dd>' + came + '</dd>' : '') + (went ? '<dt>Went on to</dt><dd>' + went + '</dd>' : '') + '</dl>' : '') +
    (l.length ? '<h3>' + (l.length === 1 ? 'One person is recorded here' : l.length + ' people are recorded here') + '</h3><div class="side"><ul>' + l.map(p => '<li>' + dot(p.line) + link(p) + '<small>' + esc(listYears(p.years)) + '</small></li>').join('') + '</ul></div>' : '') +
    (ev.length ? '<h3>What happened here</h3><ol class="mini">' + ev.slice(0, 80).map(e => '<li><time>' + esc(e.date) + '</time><span>' + evText(e) + '</span></li>').join('') + '</ol>' + (ev.length > 80 ? '<p class="muted">The first 80 of ' + ev.length + ' events.</p>' : '') : '');
}
function groupsPanel() {
  const here = g => g.people.filter(k => role(P.get(k))).length, row = g => '<button class="grp" data-g="' + g.id + '" aria-pressed="' + (S.group === g.id) + '"><span>' + esc(g.title) + (g.sub ? '<small>' + esc(g.sub) + '</small>' : '') + '</span><b>' + here(g) + '</b></button>';
  const on = GROUPS.filter(here), heads = [...new Set(on.map(g => g.head))];
  return '<h2 class="ttl">Groups</h2><p class="lede">Choose one to pick out those people, and the lines that join them to ' + esc(YOU) + ', in every view.</p><button class="grp all" data-g="" aria-pressed="' + !S.group + '"><span>Everyone</span><b>' + F.people.filter(p => role(p) && (role(p) !== 'possible' || inTree(p))).length + '</b></button>' + heads.map(h => '<h3>' + esc(h) + '</h3>' + on.filter(g => g.head === h).map(row).join('')).join('');
}
const plain = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
/* Search: every word must match, in any order. If nothing does, the closest known names are tried. */
const NAMES = (() => { const m = new Map(); for (const p of F.people) for (const w of plain(p.name + ' ' + (p.short || '')).split(/[^a-z]+/)) if (w.length > 2) m.set(w, (m.get(w) || 0) + 1); return m; })();
function apart(a, b) { // letters added, dropped, changed or swapped
  const d = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) { d[i] = [i]; for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); } }
  return d[a.length][b.length];
}
const closest = w => { if (w.length < 4 || [...NAMES.keys()].some(n => n.startsWith(w))) return w; let best = w, least = w.length < 6 ? 1.5 : 2.5; for (const [n, k] of NAMES) { if (Math.abs(n.length - w.length) - .1 >= least) continue; const x = apart(w, n) - Math.min(k, 99) / 1000; if (x < least) { least = x; best = n; } } return best; };
/* What each person and record can be found by, worked out once. */
const TEXTS = new Map(), textOf = x => { let t = TEXTS.get(x); if (!t) { const n = plain(x.name || ''); TEXTS.set(x, t = x.facts ? { n, parts: n.split(/[^a-z0-9]+/), all: plain([x.name, x.years, relates(x), x.bio || x.card, ...x.facts.map(f => f.label + ' ' + place(f.place))].join(' ')) } : { all: plain(x.title + ' ' + x.place + ' ' + x.type) }); } return t; };
function matches(words) {
  const every = f => words.every(f), score = p => { const { n, parts, all } = textOf(p); return n.startsWith(words.join(' ')) ? 4 : every(w => parts.some(x => x.startsWith(w))) ? 3 : every(w => n.includes(w)) ? 2 : every(w => all.includes(w)) ? 1 : 0; };
  const far = p => role(p) ? Math.abs(gen(p) - 1) : 99;
  return [F.people.map(p => [score(p), p]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || far(a[1]) - far(b[1])), F.artifacts.filter(a => every(w => textOf(a).all.includes(w)))];
}
/* Something to try in the search box, taken from this family. */
const SUCH = (() => { const homes = new Map(); for (const p of F.people) for (const k of PLACED.get(p.id)) homes.set(town(k), (homes.get(town(k)) || 0) + 1); const l = [Object.values(LINES)[0], [...homes].sort((a, b) => b[1] - a[1])[0]?.[0]].filter(Boolean); return 'Try a name, a place or a job' + (l.length ? ', such as ' + l.map(x => '“' + esc(x) + '”').join(' or ') : '') + '.'; })();
function found(q) {
  let words = plain(q).split(/[^a-z0-9]+/).filter(Boolean), hint = ''; if (!words.length) return '<p class="muted">' + SUCH + '</p><p><a href="#/people">See everyone as a list</a></p>';
  let [l, r] = matches(words);
  if (!l.length && !r.length) { const near = words.map(closest); if (near.join() !== words.join()) { [l, r] = matches(near); if (l.length) hint = '<p>Nothing matches that spelling. Showing <b>' + near.map(w => esc(w[0].toUpperCase() + w.slice(1))).join(' ') + '</b> instead.</p>'; } }
  return hint + (l.length ? '<p class="muted">' + count1(l.length, 'person', 'people') + (l.length > 40 ? '. The first 40 are shown.' : '') + '</p><div class="side"><ul>' + l.slice(0, 40).map(([, p]) => '<li>' + dot(p.line) + link(p) + '<small>' + esc(listYears(p.years)) + ' · ' + esc(relates(p)) + '</small></li>').join('') + '</ul></div>' : '<p>No one matches that. Try just a first name or a surname, or <a href="#/people">see everyone as a list</a>.</p>') + (r.length ? '<h3>Records</h3>' + thumbs(r.slice(0, 8)) : '');
}

/* ---------- Reading pages ---------- */
const table = (head, rows, cls = '') => '<div class="scroll"><table class="' + (head.length > 3 ? 'stack ' : '') + cls + '"><thead><tr>' + head.map(h => '<th scope="col">' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map((c, i) => '<td data-h="' + esc(head[i] || '') + '">' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
const missing = () => { main.innerHTML = '<h1>Page not available</h1><p><a href="#/family">Back to the family</a></p>'; };
/* How sure we are of this person, in words, and of the whole line back to the centre. */
function sure(p) {
  const w = p !== READER && MINE.role(p) ? steps(p).weak : null;
  return badge(p.link) + ' <span class="muted">' + (p.link === 'Confirmed' ? 'This person’s own link is ' : 'This person’s own link: ') + MEANS[p.link] + '.' + (w && RANK[w.conf] < RANK[p.link] ? ' The weakest step back to you is ' + w.conf + '.' : '') + ' <a href="#/research">What the labels mean</a></span>';
}
/* An honest count of how many ancestors are fully proven, and how far back. */
function tally() {
  const l = F.people.filter(p => MINE.role(p) === 'ancestor'); if (!l.length) return ''; const sureOnes = l.filter(p => { const w = steps(p).ups.at(-1); return w && w.conf === 'Confirmed'; }).length;
  const rest = l.length - sureOnes;
  return '<p>' + (l.length === 1 ? 'There is one proven ancestor in the tree so far.' : 'Of the ' + l.length + ' proven ancestors in ' + (KEEPING ? 'the main' : 'your') + ' tree, ' + (rest ? sureOnes + (sureOnes === 1 ? ' has' : ' have') + ' a confirmed link to the child before them. The other ' + rest + (rest === 1 ? ' is' : ' are') + ' strong, not certain.' : 'every one has a confirmed link to the child before them.')) + ' The further back you go, the more likely it is that something is wrong.</p>';
}
const tales = p => { const l = F.chapters.filter(c => c.paras.some(t => t.includes('[[' + p.id + '|'))).sort((a, b) => b.paras[0].startsWith('[[' + p.id + '|') - a.paras[0].startsWith('[[' + p.id + '|')).slice(0, 3); return l.length ? '<p class="tales">' + (l.length > 1 ? 'Read the stories: ' : 'Read the story: ') + l.map(c => '<a href="#/stories/' + c.id + '">' + esc(c.title) + '</a>').join('; ') + '</p>' : ''; };
function person(id) {
  const p = P.get(id); if (!p) return missing();
  const refs = [], ref = s => { let i = refs.indexOf(s); if (i < 0) i = refs.push(s) - 1; return '<sup><a href="#" data-src="' + (i + 1) + '" aria-label="Source ' + (i + 1) + '">' + (i + 1) + '</a></sup>'; }, docs = recordsOf(p), pics = picsOf(x => x.people.includes(id) && !x.of?.includes(id)), faces = picsOf(x => x.of?.includes(id) && !x.filmed, 24), him = { f: 'her', m: 'him' }[sex(p)] || 'them';
  const list = [...p.facts].sort((a, b) => (a.sort || 'z').localeCompare(b.sort || 'z')).map(f => '<li><time>' + esc(f.date || 'Undated') + '</time><div>' + esc(f.label) + (f.place ? '<span class="muted">, ' + esc(place(f.place)) + '</span>' : '') + ' ' + f.src.map(ref).join('') + '</div>' + badge(f.conf) + (f.note ? '<p class="note">' + esc(f.note) + '</p>' : '') + '</li>').join('');
  main.innerHTML = '<p class="crumbs">' + (role(p) ? '<a href="#/family/' + id + '">See ' + (p === READER ? 'yourself' : esc(callName(p))) + ' in the family</a>' : '<a href="#/family">Back to the family</a>') + '</p><h1>' + esc(p.name) + '</h1><p class="lede">' + esc(p.years) + ' · ' + called(p) + '</p><p class="sure">' + sure(p) + '</p>' +
    '<div class="two who"><div class="top1">' + (p.bio ? '<p class="bio">' + esc(p.bio) + '</p>' : '') + tales(p) + '</div><div class="rest">' + (possible(p) ? '<p class="note1"><b>Not proven.</b> ' + esc((KEEPING && p.proof) || 'This person is a lead, not a settled ancestor.') + '</p>' : '') +
    (faces.length || p.hear ? '<section class="meet"><h2 id="pictures">' + (faces.length && p.hear ? 'See and hear ' : p.hear ? 'Hear ' : 'See ') + him + '</h2>' + (p.hear || []).map(h => '<figure class="hear"><figcaption><b>' + esc(h.title) + '.</b> ' + esc(h.text) + ' <small>' + esc(h.length) + '. <a href="' + esc(h.url) + '" target="_blank" rel="noopener noreferrer">Where it came from</a></small></figcaption>' + (h.poster ? '<video controls playsinline preload="none" width="640" height="486" poster="sounds/' + h.poster + '"' : '<audio controls preload="none"') + ' src="sounds/' + h.file + '" aria-label="' + esc(h.title) + '"></' + (h.poster ? 'video>' : 'audio>') + (h.words ? '<details class="words"><summary>Read the words</summary><p class="muted">Written down by computer and tidied a little, so a few words may be wrong.</p>' + h.words.map(t => '<p>' + esc(t) + '</p>').join('') + '</details>' : '') + '</figure>').join('') + (faces.length ? figs(faces) : '') + '</section>' : '') + (p.times ? '<section class="times"><h2>What life was like</h2>' + p.times.map(t => '<p>' + esc(t.text) + ' <small>' + esc(F.sources[t.src].cite) + (F.sources[t.src].url ? ' <a href="' + esc(F.sources[t.src].url) + '" target="_blank" rel="noopener noreferrer">Where it came from</a>' : '') + '</small></p>').join('') + '<p class="muted">This is about the place or the trade. It is not a record of ' + esc(p.name.replace(/^(Sir|Dame) /, '').split(/[ ,]/)[0]) + '.</p></section>' : '') + (list ? '<h2>Key events</h2><ol class="events">' + list + '</ol>' : '') + (docs.length ? '<h2 id="records">Records</h2>' + thumbs(docs) : '') + (pics.length ? '<h2' + (faces.length || p.hear ? '' : ' id="pictures"') + '>Places and things in ' + ({ f: 'her', m: 'his' }[sex(p)] || 'their') + ' life</h2>' + figs(pics) : '') +
    (KEEPING && p.open.length ? '<h2>Still to find out</h2><ul>' + p.open.map(o => '<li><p>' + esc(o) + '</p></li>').join('') + '</ul>' : '') +
    (refs.length ? '<h2>Sources</h2><ol class="src">' + refs.map((s, i) => { const x = F.sources[s]; return '<li id="s' + (i + 1) + '" tabindex="-1"><b>' + esc(x.kind) + '.</b> ' + esc(x.cite) + (x.url ? ' <a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">Open the source site</a>' : '') + '</li>'; }).join('') + '</ol>' : '') + '</div>' +
    '<aside class="side"><section><h2>Family</h2>' + familyList(p) + '</section>' + related(p) + '<section class="acts">' + fromHere(p) + '<a class="btn" href="#/family/' + id + '/with">How are ' + (p === READER ? 'you' : 'they') + ' related to someone else?</a></section></aside></div>';
  $$('[data-src]', main).forEach(a => a.onclick = e => { e.preventDefault(); const t = $('#s' + a.dataset.src, main); t.scrollIntoView({ block: 'center' }); t.focus({ preventScroll: true }); });
}
function people() {
  let h = ''; const l = F.people.filter(p => role(p)), poss = l.filter(p => role(p) === 'possible').length;
  const outside = F.people.length - l.length, deepest = Math.max(...l.map(gen)); for (let g = Math.min(...l.map(gen)); g <= deepest; g++) { const now = l.filter(p => gen(p) === g).sort((a, b) => a.line.localeCompare(b.line) || bornAbout(a) - bornAbout(b)); if (now.length) h += '<details class="gen"' + (g < 4 ? ' open' : '') + '><summary><h2>' + esc(GENERATION(g)) + ' <small>' + now.length + '</small></h2></summary><div class="grid">' + now.map(p => '<a class="pcard" href="#/person/' + p.id + '"><b>' + dot(p.line) + esc(p.name) + '</b><span class="muted">' + esc(p.years) + '</span><small>' + esc(relates(p)) + '</small>' + (g => g === 'Confirmed' ? '' : badge(g))(role(p) === 'possible' ? 'Possible' : p.link) + '</a>').join('') + '</div></details>'; }
  main.innerHTML = '<h1>Everyone</h1><p class="lede">' + (l.length - poss) + ' people' + (poss ? ', and ' + poss + (poss === 1 ? ' possible one who is' : ' possible ones who are') + ' not proven' : '') + '. Tap a generation to open it. Anyone without a label is confirmed.' + (outside ? ' Another ' + outside + ' are related only by marriage or more distantly. Search finds them.' : '') + '</p>' + h;
}
const jumps = l => '<p class="jump">' + l.map(([id, t]) => '<button data-to="' + id + '">' + esc(t) + '</button>').join('') + '</p>', jumping = () => $$('[data-to]', main).forEach(b => b.onclick = () => { pouring?.all(); const t = $('#' + b.dataset.to, main); if (t.tagName === 'DETAILS') t.open = true; t.scrollIntoView(); t.focus({ preventScroll: true }); });
function timeline() {
  const by = {}; for (const e of EVENTS) (by[e.sort.slice(0, 3) + '0s'] ||= []).push(e);
  const years = Object.entries(by).map(([y, l]) => '<div class="year" id="y' + y + '" tabindex="-1"><b>' + y + '</b><ul>' + l.map(e => '<li>' + dot(e.who[0].line) + evText(e) + ' ' + badge(e.conf) + '<br><span class="muted">' + esc([e.date, place(e.place)].filter(Boolean).join(', ')) + '</span></li>').join('') + '</ul></div>');
  pour('<p class="crumbs"><a href="#/time">See this as lifelines</a></p><h1>Events, decade by decade</h1><p class="lede">Every dated event, with how sure we are of it. Pick a century to jump to it.</p>' + jumps([...new Map(Object.keys(by).map(y => [y.slice(0, 2), y]).reverse())].reverse().map(([c, y]) => ['y' + y, c + '00s'])) + years.slice(0, 8).join(''), years.slice(8));
  jumping();
}

/* How many generations back each grandparent's family goes, counting the start as the first: with every step confirmed, and with strong steps too. The first count stops at the first link that is not confirmed, even a parent's. */
function reaches(start) {
  const memo = new Map(), long = (p, sure) => { const key = p.id + sure; if (!memo.has(key)) memo.set(key, 1 + Math.max(0, ...parentsOf(p).filter(([k]) => !sure || gradeOf(p, k) === 'Confirmed').map(([, q]) => long(q, sure)))); return memo.get(key); };
  return parentsOf(start).flatMap(([k, q]) => parentsOf(q).map(([j, p]) => [p, gradeOf(start, k) !== 'Confirmed' ? 1 : gradeOf(q, j) !== 'Confirmed' ? 2 : 2 + long(p, true), 2 + long(p, false)]));
}
function depths() {
  const rows = reaches(READER); if (!rows.length) return ''; const plainly = new Set(rows.map(([p]) => p.line)).size === rows.length;
  return '<p>How many generations back each family goes, counting ' + (KEEPING ? esc(callName(READER)) : 'you') + ' as the first:</p><table class="lines"><thead><tr><th scope="col">Family</th><th scope="col">Every step confirmed</th><th scope="col">Including strong steps</th></tr></thead><tbody>' + rows.map(([p, sure, all]) => '<tr><td>' + dot(p.line) + esc(plainly && LINES[p.line] || p.short || p.name) + '</td><td>' + sure + '</td><td>' + all + '</td></tr>').join('') + '</tbody></table>';
}
const GRADES1 = () => '<ul class="grades">' + Object.entries(MEANS).map(([k, v]) => '<li>' + badge(k) + ' ' + v + '</li>').join('') + '</ul>';
const READING = () => (F.meta.dates ? '<h2>How to read the dates</h2><p>' + esc(F.meta.dates) + '</p>' : '') + (OFF.has('places') ? '' : '<h2>The map</h2><p>Someone is counted in every place a record names. In a single year they appear at the last place a record put them, so a move shows when it was first written down, which may be later than it happened. The borders are today’s, not those of the time. They come from Natural Earth.</p>') + '<p class="muted">Last updated ' + new Date(F.meta.updated + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + '</p>';
function research() {
  if (!KEEPING) { main.innerHTML = '<h1>How sure are we?</h1><p class="lede">Every fact here comes from a record or from someone in the family, and says how sure we are of it.</p>' + GRADES1() + tally() + depths() + READING(); return; }
  const asks = F.people.filter(p => p.open.length && KEPT.role(p)).sort((a, b) => KEPT.gen(a) - KEPT.gen(b) || bornAbout(b) - bornAbout(a)), total = l => l.reduce((n, p) => n + p.open.length, 0);
  const parts = [...Object.entries(LINES).map(([k, t]) => [k, t, asks.filter(p => p.line === k)]), ['others', 'Close family', asks.filter(p => !LINES[p.line])]].filter(x => x[2].length), kinds = [...new Set(F.next.map(n => n.kind))];
  const drawer = (id, title, n, inside) => '<details class="gen" id="' + id + '" tabindex="-1"><summary><h2>' + esc(title) + ' <small>' + n + '</small></h2></summary>' + inside + '</details>';
  main.innerHTML = '<h1>Research notes</h1><p class="lede">What to look for next, what is still unknown, and what has already been tried.</p>' + jumps([['r-sure', 'How sure we are'], F.next.length && ['r-next', 'What to do next'], asks.length && ['r-open', 'Open questions'], F.log.length && ['r-tried', 'Searches already tried']].filter(Boolean)) +
    '<h2 id="r-sure" tabindex="-1">How sure is each link?</h2>' + tally() + depths() + GRADES1() +
    (F.next.length ? '<h2 id="r-next" tabindex="-1">What to do next</h2>' : '') + kinds.map(k => '<h3>' + esc(k) + '</h3><ol class="todo">' + F.next.filter(n => n.kind === k).map(n => '<li><b>' + esc(n.title) + '</b>' + (n.cost ? '<span class="cost">' + esc(n.cost) + '</span>' : '') + '<p>' + rich(n.text) + '</p></li>').join('') + '</ol>').join('') +
    (asks.length ? '<h2 id="r-open" tabindex="-1">Open questions</h2><p>' + count1(total(asks), 'question') + ' about ' + count1(asks.length, 'person', 'people') + ', nearest generations first. Each one is also on that person’s page.</p>' : '') + parts.map(([k, t, l]) => drawer('q-' + k, t, total(l), '<ul class="ask">' + l.map(p => '<li>' + link(p) + '<small>' + esc(listYears(p.years)) + '</small>' + p.open.map(o => '<p>' + esc(o) + '</p>').join('') + '</li>').join('') + '</ul>')).join('') +
    (F.log.length ? drawer('r-tried', 'Searches already tried', F.log.length, '<label class="sr" for="lq">Filter the searches</label><input id="lq" type="search" autocomplete="off" placeholder="Filter by name, place or source"><p class="muted" id="ln" aria-live="polite"></p>' + table(['Family', 'Search', 'Result', 'Note'], F.log, 'wide')) : '') + READING();
  jumping(); if (!F.log.length) return;
  const trs = $$('#r-tried tbody tr', main); $('#lq').oninput = e => { const w = plain(e.target.value).split(/\s+/).filter(Boolean); let n = 0; for (const t of trs) { const on = w.every(x => plain(t.textContent).includes(x)); t.hidden = !on; n += on; } $('#ln').textContent = w.length ? count1(n, 'search matches', 'searches match') : ''; };
}
function pictures() {
  const by1 = Object.groupBy(Object.keys(F.pictures), k => F.pictures[k].group);
  main.innerHTML = '<p class="crumbs"><a href="#/records">All records</a></p><h1>Pictures</h1><p class="lede">' + count1(Object.keys(F.pictures).length, 'picture') + ' of the family, the places they lived and the things they used.</p>' + Object.entries(by1).map(([g, l]) => '<h2>' + esc(g) + '</h2>' + figs(l)).join('');
}
const PAGES = { person, people, stories, timeline, records, research, pictures };
