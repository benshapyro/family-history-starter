// Tests the starter itself, on invented families only. Usage: node tests/run.mjs [--no-browser]
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), work = mkdtempSync(join(tmpdir(), 'family-test-')), extra = process.argv.includes('--no-browser') ? ['--no-browser'] : []; let bad = 0, n = 0;
const node = (script, ...a) => { const r = spawnSync(process.execPath, [script, ...a], { encoding: 'utf8' }); return { ok: r.status === 0, code: r.status, out: r.stdout + r.stderr }; }, tool = f => join(root, 'scripts', f);
const test = (name, ok, out = '') => { n++; if (!ok) bad++; console.log((ok ? 'ok    ' : 'FAIL  ') + name + (ok ? '' : '\n' + out.trim().split('\n').slice(-12).map(l => '      ' + l).join('\n'))); return ok; };
const save = (dir, d, files = {}) => { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'family.json'), JSON.stringify(d)); for (const [f, b] of Object.entries(files)) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), b); } return dir; };
const refuses = (name, d, words, files) => { const r = node(tool('build.mjs'), save(join(work, 'r' + n), d, files), join(work, 'out')); test(name, !r.ok && words.test(r.out), r.out); };

console.log('Families that should work');
for (const f of [...(existsSync(join(root, 'example')) ? [join(root, 'example')] : []), ...readdirSync(join(here, 'families')).filter(x => !x.startsWith('.')).map(x => join(here, 'families', x))]) { const r = node(tool('check.mjs'), f, ...extra); test(f.slice(root.length + 1) + (/NOT CHECKED/.test(r.out) ? ' (layouts not checked)' : ''), r.ok, r.out); }

console.log('Importing a tree file');
{ const to = join(work, 'imported'), ged = join(here, 'sample.ged'); test('asks who is in the middle', !node(tool('import-gedcom.mjs'), ged, '--to', to).ok); const two = node(tool('import-gedcom.mjs'), ged, '--to', to, '--root', 'Edmund Oakhollow'); test('two people with one name: asks which', !two.ok && /2 people have that name/.test(two.out), two.out);
  const r = node(tool('import-gedcom.mjs'), ged, '--to', to, '--root', 'Maren Oakhollow'); test('imports', r.ok, r.out); const d = JSON.parse(readFileSync(join(to, 'family.json'), 'utf8')), p = d.people.find(x => x.name === 'Maren Oakhollow');
  test('every imported parent is only possible', d.people.every(x => !x.father && !x.mother) && p.maybe.father && p.maybe.mother && d.people.every(x => x.facts.every(f => f.conf === 'Unconfirmed'))); test('adoptive parents are not drawn as parents by birth', !d.people.find(x => /Wilf/.test(x.name)).maybe); test('about, before and between are kept', JSON.stringify(d).includes('about 1950') && JSON.stringify(d).includes('before 3 January 1990') && JSON.stringify(d).includes('between 1951 and 1953'));
  const c = node(tool('check.mjs'), to, ...extra); test('the imported family builds', c.ok, c.out); const again = node(tool('import-gedcom.mjs'), ged, '--to', to, '--root', 'Maren Oakhollow'); test('a second import never overwrites', again.ok && existsSync(join(to, 'inbox')), again.out); }

console.log('What the build must refuse');
const S = { s: { kind: 'Record', cite: 'A record.' } }, who = (id, more = {}) => ({ id, name: 'Test ' + id, facts: [{ label: 'Born', date: '1900', conf: 'Confirmed', src: ['s'] }, { label: 'Died', date: '1970', conf: 'Confirmed', src: ['s'] }], ...more }), born = y => [{ label: 'Born', date: String(y), conf: 'Confirmed', src: ['s'] }, { label: 'Died', date: String(y + 60), conf: 'Confirmed', src: ['s'] }];
refuses('a parent with no grade', { people: [who('a', { father: 'b', facts: born(1930) }), who('b', { link: 'Confirmed' })], sources: S }, /parentLink/);
refuses('a merely possible parent in the main tree', { people: [who('a', { father: 'b', parentLink: 'Possible', facts: born(1930) }), who('b')], sources: S }, /Confirmed or Strong/);
refuses('a possible parent with no note on what would prove it', { people: [who('a', { maybe: { father: 'b' }, facts: born(1930) }), who('b', { link: 'Possible' })], sources: S }, /proof/);
refuses('a fact with no source', { people: [who('a', { facts: [{ label: 'Born', date: '1900', conf: 'Confirmed' }] })], sources: S }, /no source/);
refuses('someone who is their own ancestor', { people: [who('a', { father: 'b', parentLink: 'Strong' }), who('b', { father: 'a', parentLink: 'Strong' })], sources: S }, /own ancestor/);
refuses('a mother who had already died', { people: [who('a', { mother: 'b', parentLink: 'Strong', facts: born(1980) }), who('b')], sources: S }, /after their mother/);
refuses('a missing picture', { people: [who('a')], sources: S, pictures: { x: { file: 'gone.jpg', title: 'Gone', lic: 'Kept here for the family' } } }, /missing file/);
if (existsSync(join(root, 'example'))) { const ex = JSON.parse(readFileSync(join(root, 'example', 'family.json'), 'utf8')), p = ex.people[5], pic = Object.values(ex.pictures)[0].file;
  refuses('an example person in a real family', { people: [who('a'), { ...p, father: undefined, mother: undefined, spouse: [], facts: born(1924), link: 'Confirmed' }], sources: S }, /invented person/);
  refuses('an example person under a new id', { people: [who('a'), { ...p, id: 'other', father: undefined, mother: undefined, spouse: [], facts: born(1924), link: 'Confirmed' }], sources: S }, /invented person/);
  refuses('an example source in a real family', { people: [who('a')], sources: { ...S, mine: Object.values(ex.sources)[0] } }, /invented source/);
  refuses('an example picture under a new name', { people: [who('a')], sources: S }, /example picture/, { 'pictures/mine.jpg': readFileSync(join(root, 'example', 'pictures', pic)) }); }

// Put together here, so that the project's own files never hold them: a name that the project already uses would not count as private.
const FIRST = 'Tar' + 'quin', LAST = 'Wex' + 'combe', TOWN = 'Zen' + 'norby';
console.log('Choosing between the example and your own family, and sending changes back');
{ const copy = join(work, 'copy'), sh = (...a) => spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@users.noreply.github.com', '-c', 'commit.gpgsign=false', '-C', copy, ...a], { encoding: 'utf8' }); mkdirSync(copy);
  for (const f of readdirSync(root)) if (!['.git', 'site', 'toolkit', 'family'].includes(f)) cpSync(join(root, f), join(copy, f), { recursive: true }); mkdirSync(join(copy, 'family')); writeFileSync(join(copy, 'family', 'family.json'), '{"people":[]}');
  const build = () => node(join(copy, 'scripts', 'build.mjs')), html = () => readFileSync(join(copy, 'site', 'index.html'), 'utf8') + readFileSync(join(copy, 'site', 'data.js'), 'utf8');
  if (existsSync(join(copy, 'example'))) { let r = build(); test('no family yet: shows the example, labelled as invented', r.ok && /An invented family/.test(html()), r.out); }
  sh('init', '-q', '-b', 'main'); sh('add', '-A'); sh('commit', '-qm', 'start'); const base = sh('rev-parse', 'HEAD').stdout.trim(), mine = save(join(work, 'mine'), { people: [who('person_w', { name: FIRST + ' ' + LAST, facts: born(1900) })], places: { [TOWN.toLowerCase()]: { name: TOWN + ', Kent', lat: 51.2, lon: .7 } }, sources: S }, { ['scans/' + LAST.toLowerCase() + '-1900.jpg']: 'x' });
  const priv = () => node(join(copy, 'scripts', 'privacy-check.mjs'), '--family', mine, '--base', base), cont = () => node(join(copy, 'scripts', 'contribution-check.mjs'), '--base', base), reset = () => { sh('reset', '-q', '--hard', base); sh('clean', '-qfd'); };
  writeFileSync(join(copy, 'src', 'extra.js'), '/* A clean change. */\n'); let r = priv(); test('privacy: a clean change passes', r.code === 0, r.out); test('contribution: a clean change passes', cont().ok, cont().out);
  writeFileSync(join(copy, 'src', 'extra.js'), '/* Breaks for ' + FIRST + '  ' + LAST + '. */\n'); r = priv(); test('privacy: finds a full name', r.code === 1, r.out); writeFileSync(join(copy, 'src', 'extra.js'), '/* ' + LAST.toLowerCase() + ' */\n'); r = priv(); test('privacy: points at a surname', r.code === 2 && r.out.includes(LAST.toLowerCase()), r.out); reset();
  writeFileSync(join(copy, 'src', TOWN.toLowerCase() + '.js'), '\n'); r = priv(); test('privacy: points at a place in a file name', r.code === 2, r.out); reset();
  writeFileSync(join(copy, 'src', 'a.js'), '\n'); sh('add', '-A'); sh('commit', '-qm', 'Fix the page of ' + FIRST + ' ' + LAST); r = priv(); test('privacy: finds a name in a commit message', r.code === 1, r.out); reset();
  writeFileSync(join(copy, 'src', 'a.js'), '// ' + FIRST + ' ' + LAST + '\n'); sh('add', '-A'); sh('commit', '-qm', 'one'); rmSync(join(copy, 'src', 'a.js')); sh('add', '-A'); sh('commit', '-qm', 'two'); r = priv(); test('privacy: finds a name that was added and then removed', r.code === 1, r.out); reset();
  writeFileSync(join(copy, 'example', 'pictures', 'new.png'), Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0]), Buffer.from('tEXtAuthor\0' + FIRST + ' ' + LAST)])); r = priv(); test('privacy: finds a name inside a picture, and asks a person to look', r.code === 1 && /OPEN THESE YOURSELF/.test(r.out), r.out); reset();
  mkdirSync(join(copy, 'family', 'scans'), { recursive: true }); writeFileSync(join(copy, 'family', 'scans', 'x.txt'), 'x'); test('contribution: refuses a file in family/', !cont().ok); reset();
  writeFileSync(join(copy, 'family', 'family.json'), JSON.stringify({ people: [who('a')], sources: S })); test('contribution: refuses people in family.json', !cont().ok); r = build(); test('your own family replaces the example completely', r.ok && !/An invented family|Avelar|ex_/.test(html()) && !existsSync(join(copy, 'site', 'pictures')), r.out);
  rmSync(join(copy, 'example'), { recursive: true, force: true }); r = build(); test('still builds with the example deleted', r.ok, r.out); writeFileSync(join(copy, 'family', 'family.json'), '{"people":[]}'); r = build(); test('no family and no example: says so plainly', !r.ok && /no family to show yet/.test(r.out), r.out); }
rmSync(work, { recursive: true, force: true }); console.log('\n' + (bad ? bad + ' of ' + n + ' tests failed.' : 'All ' + n + ' tests passed.')); process.exit(bad ? 1 : 0);
