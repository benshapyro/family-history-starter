// Builds the website. Usage: node scripts/build.mjs [FAMILY_FOLDER] [OUTPUT_FOLDER]
// With nothing after it, it uses your own family/ folder once that has people in it, and the invented example/ until then.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, statSync, rmSync, readdirSync } from 'node:fs';
import { execFile, execFileSync } from 'node:child_process';
import { cpus } from 'node:os';
import vm from 'node:vm';
import { basename, join, resolve } from 'node:path';
import { root, openFamily, hasPeople, PAGES } from './lib/family.mjs';
import { areasOf, world } from './lib/map.mjs';

const own = join(root, 'family'), sample = join(root, 'example');
const folder = process.argv[2] ? resolve(process.argv[2]) : hasPeople(own) ? own : sample, out = process.argv[3] ? resolve(process.argv[3]) : join(root, 'site'), example = folder === sample;
if (!existsSync(join(folder, 'family.json'))) { console.error(example ? 'There is no family to show yet. Add people to family/family.json. (The example folder has been deleted, which is fine.)' : 'There is no family.json in ' + folder); process.exit(1); }
const { data, settings, wrong, advice } = openFamily(folder, { example });
if (wrong.length) { console.error(wrong.length + ' problem(s). Nothing was built.\n- ' + wrong.join('\n- ')); process.exit(1); }

/* ---------- Pictures ---------- */
const shots = [...data.artifacts.flatMap(a => (a.img || []).map(([f, w]) => ['scans', f, w])), ...Object.values(data.pictures).map(x => ['pictures', x.file, x.w])];
// A small copy must never show what its original no longer does (a covered name, say). If a picture differs from the one the site has, its small copies go first, whatever the dates on the files say.
const stem = f => f.replace(/\.\w+$/, '').normalize('NFC'), smalls = d => { const at = join(out, 'small', d); return existsSync(at) ? readdirSync(at).map(n => [join(at, n), n.replace(/-\d+\.(webp|jpg)(\.png)?$/, '').normalize('NFC')]) : []; };
for (const d of ['scans', 'pictures']) {
  const same = new Set(shots.filter(([k, f]) => { const had = join(out, d, f); return k === d && existsSync(had) && readFileSync(had).equals(readFileSync(join(folder, d, f))); }).map(x => stem(x[1])));
  for (const [path, of] of smalls(d)) if (!same.has(of)) rmSync(path, { force: true });
}
// The site holds only what this family uses, so nothing from the example, or from a picture you took out, is left behind.
for (const d of ['scans', 'pictures', 'sounds', 'fonts']) rmSync(join(out, d), { recursive: true, force: true });
const bring = (d, f) => { mkdirSync(join(out, d), { recursive: true }); copyFileSync(join(folder, d, f), join(out, d, f)); };
mkdirSync(out, { recursive: true }); for (const [d, f] of shots) bring(d, f);
for (const p of data.people) for (const h of p.hear || []) for (const f of [h.file, h.poster]) if (f) bring('sounds', f);

// Smaller copies of each picture, so a thumbnail does not load a full-size scan. They are optional. A Mac can make them by itself, and so can any computer with cwebp and ffmpeg. Without either, the site works the same with full-size pictures.
const SIZES = [240, 360, 540, 800, 1200, 1600], can = (tool, arg) => { try { execFileSync(tool, [arg], { stdio: 'ignore' }); return true; } catch { return false; } };
const small = can('cwebp', '-version') && can('ffmpeg', '-version') ? 'webp' : process.platform === 'darwin' && existsSync('/usr/bin/sips') ? 'jpg' : false, wanted = new Set();
if (small) {
  const jobs = []; for (const d of ['scans', 'pictures']) mkdirSync(join(out, 'small', d), { recursive: true });
  for (const [d, f, w] of new Map(shots.map(s => [s[0] + s[1], s])).values()) { const from = join(folder, d, f);
    for (const s of SIZES) if (s < w * .9) { const to = join(out, 'small', d, f.replace(/\.\w+$/, '') + '-' + s + '.' + small); wanted.add(to.normalize('NFC')); if (!existsSync(to) || statSync(to).mtimeMs < statSync(from).mtimeMs) jobs.push([from, to, s]); } }
  const run = (tool, args) => new Promise((ok, no) => execFile(tool, args, e => e ? no(e) : ok()));
  const shrink = async ([from, to, s]) => {
    if (small === 'jpg') { // sips works on the picture as it is stored, so one that is stored on its side is measured the other way
      const side = +execFileSync('/usr/bin/sips', ['-g', 'orientation', from]).toString().match(/orientation: (\d)/)?.[1] > 4; await run('/usr/bin/sips', [side ? '--resampleHeight' : '--resampleWidth', String(s), '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', from, '--out', to]); return; }
    try { await run('ffmpeg', ['-v', 'error', '-y', '-i', from, '-vf', 'scale=' + s + ':-1:flags=lanczos+accurate_rnd+full_chroma_int,unsharp=3:3:1:3:3:0', '-frames:v', '1', to + '.png']); await run('cwebp', ['-quiet', '-q', '80', '-m', '6', '-sharp_yuv', to + '.png', '-o', to]); } finally { rmSync(to + '.png', { force: true }); } };
  await Promise.all(Array.from({ length: cpus().length }, async () => { for (let j; j = jobs.pop();) await shrink(j); }));
}
for (const d of ['scans', 'pictures']) for (const [path] of smalls(d)) if (!wanted.has(path.normalize('NFC'))) rmSync(path, { force: true }); // sizes and pictures no longer used
data.meta.small = small;

/* ---------- Data ---------- */
// The data is split by when it is needed. data.js has what the charts and panels use, more.js the rest of the text, and map.js the borders.
const pack = v => "JSON.parse('" + JSON.stringify(v).replace(/[\\']/g, m => '\\' + m) + "')";
const LATER = ['open', 'times', 'hear'], BODY = ['head', 'rows', 'analysis', 'src', 'original'], later = p => p.card ? [...LATER, 'bio'] : LATER; // the card beside a chart uses the short story, so the long one can wait
const pickOf = (o, keep) => Object.fromEntries(Object.entries(o).filter(([k]) => keep(k))), without = (o, keys) => pickOf(o, k => !keys.includes(k)), only = (o, keys) => pickOf(o, k => keys.includes(k));
const { people, artifacts, sources, chapters, parts, log, next, pictures, ...rest } = data;
const now = { ...rest, people: people.map(p => ({ ...without(p, later(p)), facts: p.facts.map(f => without(f, ['src', 'note'])) })), artifacts: artifacts.map(a => without(a, BODY)) };
const after = { people: people.map(p => [only(p, later(p)), p.facts.map(f => only(f, ['src', 'note']))]), artifacts: artifacts.map(a => only(a, BODY)), rest: { sources, chapters, parts, log, next, pictures } };
writeFileSync(join(out, 'data.js'), 'window.FAMILY=' + pack(now) + ';\n');
writeFileSync(join(out, 'more.js'), '(m=>{const F=window.FAMILY;m.people.forEach(([p,f],i)=>{const q=Object.assign(F.people[i],p);f.forEach((x,j)=>Object.assign(q.facts[j],x))});m.artifacts.forEach((a,i)=>Object.assign(F.artifacts[i],a));Object.assign(F,m.rest);arrived()})(' + pack(after) + ');\n');
// Only the countries this family lived in bring their inner borders.
const lived = [...new Set(Object.values(data.places).filter(x => x.lat != null).map(x => x.country))].filter(c => areasOf(c));
writeFileSync(join(out, 'map.js'), 'window.OUTLINES=' + pack({ countries: world(), areas: Object.fromEntries(lived.map(c => [c, areasOf(c)])) }) + ';arrived();\n');

/* ---------- The page ---------- */
const src = f => readFileSync(join(root, 'src', f), 'utf8'), html = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// The page itself carries the first picture: its styles, menus, controls and the part of the Family chart that shows first. The site's own code works them out here.
const blank = () => ({ getContext: () => ({ measureText: () => ({ width: 0 }) }) });
const run = vm.createContext({ document: { getElementById: blank, createElement: blank, querySelector: blank }, innerWidth: 1440, innerHeight: 900, console, URLSearchParams }); run.window = run; run.FAMILY = JSON.parse(JSON.stringify(data));
vm.runInContext([src('draw.js') + '\n;S.maybe = MAYBE0 = !!window.FAMILY.meta.maybe;', ...['core.js', 'charts.js', 'branch.js', 'library.js', 'pages.js'].map(src)].join('\n') + '\n;window.made={M:ringModel(),bars:navHtml("family"),foot:footHtml("family")}', run);
const { M, bars, foot } = run.made, tall = M.R[5] + 34, broad = M.R[4] + 10, wantsAll = !(M.deep > 8);
// rings() opens wide screens on a band this tall and narrow ones on a strip this broad, up to two and a half times as tall. Nothing outside those can be in the first view.
const edge = 24, inView = (x0, y0, x1, y1) => wantsAll || (y1 > -tall - edge && y0 < tall + edge) || (x1 > -broad - edge && x0 < broad + edge && y1 > -broad * 2.5 && y0 < broad * 2.5), used = new Map(), dots = [], who = [], whoAt = new Map(), inks = [];
const inkAt = c => { if (!inks.includes(c)) inks.push(c); return inks.indexOf(c); };
const take = i => { if (!used.has(i)) { const d = M.dots[i]; if (!whoAt.has(d.id)) { whoAt.set(d.id, who.length); who.push([d.id, d.text, d.sub ?? '', inkAt(d.c), d.born, d.tight]); } used.set(i, dots.length); dots.push([whoAt.get(d.id), Math.round(d.x * 10), Math.round(d.y * 10), Math.round(d.r * 10), d.f, d.g]); } return used.get(i); };
const free = M.lines.filter(l => l.free).map(l => [l.p, l.f, inkAt(l.c), l.born]), lines = M.lines.filter(l => !l.free && inView(l.x0, l.y0, l.x1, l.y1)), ends = new Set(lines.flatMap(l => [l.a, l.b])); M.dots.forEach((d, i) => { if (ends.has(i) || inView(d.x, d.y, d.x, d.y)) take(i); });
// Sent as columns, some as the step from the one before, because that packs three times smaller.
const columns = (rows, steps) => (rows[0] || []).map((_, i) => rows.map((r, j) => steps.includes(i) && j ? r[i] - rows[j - 1][i] : r[i]));
const early = { maybe: data.meta.maybe, M: { part: true, R: M.R, deep: M.deep, group: false, root: M.root, edge: M.edge, below: M.below, label: M.label, named: M.named }, inks, free, who: columns(who, []), dots: columns(dots, [0, 1, 2]), lines: columns(lines.map(l => [take(l.a), take(l.b), l.f]).map(([a, b, f]) => [a, b - a, f]), [0]) };

const c = settings.colours, mix = (a, b, part) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * part + parseInt(b.slice(i, i + 2), 16) * (1 - part)).toString(16).padStart(2, '0')).join('');
for (const f of Object.values(settings.fonts.files || {})) { mkdirSync(join(out, 'fonts'), { recursive: true }); copyFileSync(join(folder, f), join(out, 'fonts', basename(f))); }
const theme = '--paper:' + c.paper + ';--ink:' + c.ink + ';--soft:' + c.soft + ';--rule:' + c.rule + ';--wash:' + c.wash + ';--living:' + mix(c.soft, c.paper, .95) + ';--grid:' + mix(c.ink, c.paper, .08) + ';--band:' + mix('#9a8450', c.paper, .13) + ';' + data.lines.map(l => '--l-' + l.id + ':' + l.colour + ';').join('') + '--sans:' + settings.fonts.body + ';--heads:' + (settings.fonts.headings || 'var(--sans)') + ';';
const faces = Object.entries(settings.fonts.files || {}).map(([name, f]) => '@font-face{font-family:"' + name.replace(/["\\<]/g, '') + '";src:url("fonts/' + encodeURIComponent(basename(f)) + '");font-weight:100 900}').join('');
let page = src('index.html'); const put = (k, v) => { page = page.replaceAll('<!--' + k + '-->', () => v); };
put('title', html(settings.title)); put('notice', example ? '<p class="notice"><b>An invented family.</b> Nobody here is real.<span> This shows what the site can do, and yours will replace it.</span></p>' : '');
put('style', '<style>' + faces + src('style.css').replace('/*theme*/', () => theme) + '</style>'); for (const k in bars) put(k, bars[k]); put('foot', foot);
put('first', '<script>' + src('draw.js') + 'first(' + JSON.stringify(early).replace(/</g, '\\x3c') + ');</script>');
writeFileSync(join(out, 'index.html'), page);
for (const f of ['core.js', 'charts.js', 'branch.js', 'library.js', 'pages.js', 'app.js']) copyFileSync(join(root, 'src', f), join(out, f));

if (advice.length) console.log(advice.length + ' suggestion(s). The site was still built.\n- ' + advice.slice(0, 25).join('\n- ') + (advice.length > 25 ? '\n- and ' + (advice.length - 25) + ' more' : ''));
const hidden = PAGES.filter(p => !data.meta.pages.includes(p)); if (hidden.length) console.log('Pages not shown, because they are switched off or empty: ' + hidden.join(', '));
console.log((example ? 'Built the invented example' : 'Built your family') + ': ' + data.people.length + ' people, ' + data.artifacts.length + ' records, ' + data.chapters.length + ' stories.\nOpen ' + join(out, 'index.html'));
