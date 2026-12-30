// Checks a family and its built site. Usage: node scripts/check.mjs [FAMILY_FOLDER] [--no-browser]
// Without a folder it checks the family that the build would show.
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root, hasPeople } from './lib/family.mjs';
import { guard } from './lib/starter.mjs';

const args = process.argv.slice(2), noBrowser = args.includes('--no-browser'), asked = args.find(a => !a.startsWith('--'));
const folder = asked ? resolve(asked) : hasPeople(join(root, 'family')) ? join(root, 'family') : join(root, 'example'), site = mkdtempSync(join(tmpdir(), 'family-site-')), wrong = [];
const finish = async () => { rmSync(site, { recursive: true, force: true }); if (wrong.length) { console.error('\n' + wrong.length + ' problem(s):\n- ' + [...new Set(wrong)].slice(0, 60).join('\n- ')); process.exit(1); } if (hasPeople(join(root, 'family')) && guard(root) === 'off') console.log('\nNOT ON: the check that stops your family being pushed somewhere public. Run: node scripts/setup.mjs'); console.log('\nAll checks passed.'); };

/* 1. It builds, and the build refuses anything it can prove wrong. */
try { console.log(execFileSync(process.execPath, [join(root, 'scripts', 'build.mjs'), folder, site], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).replace(/\nOpen .*/, '').trim()); } catch (e) { console.error((e.stderr || e.message).trim()); rmSync(site, { recursive: true, force: true }); process.exit(1); }

/* 2. Every file the site uses is there, nothing extra is, and nothing on it calls out to the internet by itself. */
const walk = (d, at = '') => readdirSync(d).flatMap(n => statSync(join(d, n)).isDirectory() ? walk(join(d, n), at + n + '/') : [at + n]), files = walk(site), pages = files.filter(f => /\.(html|js)$/.test(f)).map(f => [f, readFileSync(join(site, f), 'utf8')]);
const F = (() => { const window = {}; let more; const arrived = () => {}; new Function('window', pages.find(p => p[0] === 'data.js')[1])(window); new Function('window', 'arrived', pages.find(p => p[0] === 'more.js')[1])(window, arrived); return window.FAMILY; })();
const used = new Set([...F.artifacts.flatMap(a => (a.img || []).map(x => 'scans/' + x[0])), ...Object.values(F.pictures).map(x => 'pictures/' + x.file), ...F.people.flatMap(p => (p.hear || []).flatMap(h => [h.file, h.poster].filter(Boolean).map(f => 'sounds/' + f)))].map(f => f.normalize('NFC')));
for (const f of used) if (!files.some(x => x.normalize('NFC') === f)) wrong.push('missing from the site: ' + f);
for (const f of files) if (/^(scans|pictures|sounds)\//.test(f) && !used.has(f.normalize('NFC'))) wrong.push('on the site but not used: ' + f);
for (const [f, t] of pages) if (/<(?:script|link|iframe)[^>]+(?:src|href)="https?:|@import|url\(["']?https?:/.test(t)) wrong.push(f + ': loads something from the internet');
if (folder !== join(root, 'example')) for (const [f, t] of pages) if (/An invented family\.<\/b>/.test(t)) wrong.push(f + ': still says this is the invented family');
console.log('Checked ' + files.length + ' files.');

/* 3. Every page, at the size of a phone, a tablet and a laptop. This needs a test browser, which is optional. */
const find = async () => { for (const base of [join(root, 'toolkit', 'browser', 'x.js'), join(process.cwd(), 'x.js')]) try { const p = createRequire(base).resolve('playwright'); return (await import(pathToFileURL(p).href)).chromium ?? (await import(pathToFileURL(p).href)).default.chromium; } catch { /* not here */ } return null; };
const chromium = noBrowser ? null : await find();
if (!chromium) { console.log('\nNOT CHECKED: how the pages look. ' + (noBrowser ? '' : 'For that, install a test browser once:\n  npm install --prefix toolkit/browser playwright\n  npx --prefix toolkit/browser playwright install chromium\nOr open the site and look at each page yourself, wide and narrow.')); await finish(); process.exit(0); }
let browser; try { browser = await chromium.launch(); } catch (e) { console.log('\nNOT CHECKED: how the pages look. The test browser would not start: ' + e.message.split('\n')[0] + '\nTry: npx --prefix toolkit/browser playwright install chromium'); await finish(); process.exit(0); }
const spread = (l, n) => l.length <= n ? l : Array.from({ length: n }, (_, i) => l[Math.floor(i * l.length / n)]), tabs = [...F.meta.pages, 'people', 'timeline', ...(Object.keys(F.pictures).length ? ['pictures'] : [])];
const routes = [...tabs, ...spread(F.people, 40).map(p => 'person/' + p.id), ...spread(F.people, 12).map(p => 'family/' + p.id), ...spread(F.artifacts, 25).map(a => 'records/' + a.id), ...spread(F.chapters, 25).map(c => 'stories/' + c.id), ...spread(F.people, 4).map(p => 'family/' + p.id + '/page'), ...(tabs.includes('places') ? ['places/everywhere', ...spread(Object.keys(F.places || {}).filter(k => F.places[k].at || F.places[k].lat != null), 6).map(k => 'places/@' + k)] : []), ...(tabs.includes('records') ? ['records/~all'] : [])], has = { person: new Set(F.people.map(p => p.id)), records: new Set(F.artifacts.map(a => a.id)), stories: new Set(F.chapters.map(c => c.id)) };
const kinds = new Set(F.artifacts.map(a => a.kind));
let looked = 0;
for (const [name, width, height] of [['phone', 390, 844], ['tablet', 820, 1180], ['laptop', 1440, 900]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), page = await ctx.newPage(); let at = ''; page.on('pageerror', e => wrong.push(at + ' on a ' + name + ': ' + e.message)); page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) wrong.push(at + ' on a ' + name + ': asked the internet for ' + r.url()); });
  await page.goto(pathToFileURL(join(site, 'index.html')).href); await page.waitForTimeout(600);
  for (const r of routes) { at = r; await page.evaluate(r => { location.hash = '#/' + r; }, r); await page.waitForTimeout(tabs.includes(r) ? 500 : 120); looked++;
    const seen = await page.evaluate(async () => { document.querySelectorAll('#main img[loading=lazy]').forEach(i => { i.loading = 'eager'; }); await Promise.race([Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(ok => { i.onload = i.onerror = ok; }))), new Promise(ok => setTimeout(ok, 4000))]);
      const text = document.body.innerText, d = document.documentElement; return { wide: d.scrollWidth - d.clientWidth, dead: [...document.images].filter(i => i.complete && !i.naturalWidth && i.getAttribute('src')).map(i => i.getAttribute('src')), odd: (text.match(/\b(undefined|NaN|\[object Object\])\b/) || [])[0], empty: !document.querySelector('#chart svg, #chart canvas') && (document.querySelector('#main')?.innerText || '').trim().length < 10, head: document.querySelector('.top .tools')?.getBoundingClientRect().top - (document.querySelector('.top .brand')?.getBoundingClientRect().top || 0), links: [...document.querySelectorAll('a[href^="#/"]')].map(a => a.getAttribute('href').slice(2)), lost: /That page is not here|not found/i.test(document.querySelector('#main h1')?.innerText || '') }; });
    const say = s => wrong.push(r + ' on a ' + name + ': ' + s); if (seen.wide > 1) say('is ' + seen.wide + 'px too wide'); if (seen.dead.length) say('a picture did not load: ' + seen.dead[0]); if (seen.odd) say('shows the word "' + seen.odd + '"'); if (seen.empty) say('is empty'); if (seen.lost) say('was not found'); if (Math.abs(seen.head) > 24) say('the title and the menu are on different lines');
    for (const l of seen.links) { const [k, id] = l.split('/'); if (has[k] && id && !has[k].has(decodeURIComponent(id)) && !(k === 'records' && (id === '~all' || kinds.has(decodeURIComponent(id).slice(1))))) say('links to something that is not there: ' + l); } }
  await ctx.close(); }
await browser.close(); console.log('Looked at ' + routes.length + ' pages on a phone, a tablet and a laptop (' + looked + ' views).');
await finish();
