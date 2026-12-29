// Decides whether a push may go ahead. push-guard.mjs, which git runs before every push, and the tests use this.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { git, SHIPPED } from './changes.mjs';

const NOTHING = /^0+$/;
/* The empty family file that the project ships has nothing in any of these. One that cannot be read counts as a family. */
const holdsFamily = text => { try { const d = JSON.parse(text.trim()); return ['people', 'places', 'sources', 'artifacts', 'pictures', 'chapters', 'log', 'next'].some(k => Object.keys(d[k] || {}).length); } catch { return true; } };
const isPrivate = f => (/(^|\/)family\//i.test(f) && !SHIPPED.includes(f)) || /^(site|toolkit|backups)\//i.test(f) || (/\.(ged|gedcom|gdz)$/i.test(f) && !f.startsWith('tests/'));

/* The first sign of a family, in the folder now or anywhere in the history being sent. A file that was added and later removed is still in the history. */
export function familyIn(root, commits) {
  const own = join(root, 'family'), now = join(own, 'family.json'), files = (d, at) => readdirSync(d).flatMap(n => n.startsWith('.') ? [] : statSync(join(d, n)).isDirectory() ? files(join(d, n), at + n + '/') : [at + n]);
  if (existsSync(now) && holdsFamily(readFileSync(now, 'utf8'))) return 'family/family.json has your family in it';
  if (existsSync(own)) for (const f of files(own, 'family/')) if (!SHIPPED.includes(f)) return 'this folder holds ' + f;
  const seen = new Set();
  for (const c of commits) for (const line of git(root, '-c', 'log.showRoot=true', 'log', '--raw', '--no-abbrev', '--no-renames', '-m', '--format=', c, '--').split('\n')) {
    const m = line.match(/^:\d+ \d+ \w+ (\w+) \w+\t(.*)$/); if (!m || seen.has(m[1] + m[2])) continue; const [, blob, f] = m; seen.add(blob + f);
    if (isPrivate(f)) return 'the history being sent holds ' + f;
    if (f === 'family/family.json' && !NOTHING.test(blob) && holdsFamily(git(root, 'cat-file', 'blob', blob))) return 'the history being sent holds a family file with people in it';
  }
  return '';
}

/* Where a push is going. "kind" is here (a folder on this computer), hidden, public or unknown. "name" leaves out any password in the address. */
export async function whereTo(url, get = fetch) {
  let path = url; if (/^file:\/\//i.test(url)) try { path = fileURLToPath(url); } catch { return { kind: 'unknown', name: 'that address', why: '' }; }
  if (existsSync(path)) return { kind: 'here', name: path };
  const m = url.match(/^(?:https?|ssh|git):\/\/(?:[^@/]*@)?([^/:]+)(?::\d+)?\/(.+)$/i) || url.match(/^(?:[^@/:]+@)?([^/:]+):(?!\/\/|:)(.+)$/), host = m?.[1].toLowerCase(), repo = m?.[2].replace(/^\/+|\/+$/g, '').replace(/\.git$/, '');
  const name = m ? host + '/' + repo : 'that address';
  if (!['github.com', 'gitlab.com'].includes(host) || !/^[\w.-]+(\/[\w.-]+)+$/.test(repo)) return { kind: 'unknown', name, why: 'Only an address at github.com or gitlab.com, or a folder on this computer, can be checked.' };
  // Asks, signed out, whether a stranger could download it. Both sites say 200 for a public project and 401 for a private one.
  try {
    const r = await get('https://' + host + '/' + repo + '.git/info/refs?service=git-upload-pack', { credentials: 'omit', signal: AbortSignal.timeout(15000) });
    return r.status === 200 ? { kind: 'public', name } : [401, 404].includes(r.status) ? { kind: 'hidden', name } : { kind: 'unknown', name, why: 'It answered with an error (' + r.status + '). Try again later.' };
  } catch { return { kind: 'unknown', name, why: 'It could not be reached. Check the internet connection and try again.' }; }
}

/* "refs" is what git tells a pre-push hook: one line for each branch, "name commit name commit". */
export async function mayPush({ root, url, refs, get }) {
  const commits = [...new Set(refs.split('\n').map(l => l.trim().split(/\s+/)[1]).filter(c => c && !NOTHING.test(c)))]; if (!commits.length) return { ok: true, say: '' };
  let found; try { found = familyIn(root, commits); } catch { found = 'the history being sent could not be read'; }
  if (!found) return { ok: true, say: '' };
  const to = await whereTo(url, get); if (to.kind === 'here') return { ok: true, say: '' };
  if (to.kind === 'hidden') return { ok: true, say: 'Checked: strangers cannot see ' + to.name + '. Keep it private, because this copy holds your family.' };
  return { ok: false, say: 'STOPPED. Nothing was sent, because ' + found + '.\n' + (to.kind === 'public' ? 'Anyone can see ' + to.name + '. An online backup must go to a project that is set to private.' : 'It is not certain that ' + to.name + ' is private. ' + to.why) + '\nIf this was meant as a fix for the starter, follow CONTRIBUTING.md, which uses a clean copy. Do not work round this check. Tell the person what happened.' };
}
