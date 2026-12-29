// What a contribution changes, compared with the version it started from.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
export const git = (repo, ...a) => execFileSync('git', ['-c', 'core.quotepath=off', '-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
/* The files in family/ that the project itself ships. They may change, as long as they stay empty of people. */
export const SHIPPED = ['family/README.md', 'family/family.json', 'family/settings.json'];
const works = f => { try { return f().trim(); } catch { return ''; } };
/* The starting point: the one given, or where this branch left the published version. */
export function startOf(repo, asked) {
  if (asked) return works(() => git(repo, 'rev-parse', '--verify', asked + '^{commit}'));
  for (const b of ['upstream/main', 'origin/main']) { const at = works(() => git(repo, 'merge-base', 'HEAD', b)); if (at) return at; }
  return '';
}
export function changes(repo, base) {
  const split = s => s.split('\0').filter(Boolean), log = git(repo, 'log', '--format=%an%n%ae%n%cn%n%ce%n%B', base + '..HEAD'), touched = split(git(repo, 'log', '--format=', '--name-only', '-z', '-m', base + '..HEAD')).map(f => f.trim()).filter(Boolean);
  // Files changed now, files not yet committed, and files that any commit on the way touched: a file that was added and then removed is still in the history.
  const now = [...split(git(repo, 'diff', '--name-only', '-z', '--no-renames', base)), ...split(git(repo, 'ls-files', '--others', '--exclude-standard', '-z'))], names = [...new Set([...now, ...touched])].sort();
  const isText = b => !b.subarray(0, 8000).includes(0), read = f => { const p = join(repo, f); return existsSync(p) && statSync(p).isFile() ? readFileSync(p) : null; };
  const added = git(repo, 'log', '-p', '-m', '--no-renames', '--format=', base + '..HEAD').split('\n').filter(l => /^[+-](?![+-]{2} )/.test(l)).map(l => l.slice(1)).join('\n');
  const uncommitted = git(repo, 'diff', '--no-renames', 'HEAD').split('\n').filter(l => /^[+-](?![+-]{2} )/.test(l)).map(l => l.slice(1)).join('\n'), untracked = split(git(repo, 'ls-files', '--others', '--exclude-standard', '-z'));
  const texts = [['the commit messages and authors', log], ['lines changed in the commits', added], ['lines changed and not yet committed', uncommitted]], pictures = [];
  for (const f of names) { const b = read(f); if (!b) continue; if (!isText(b)) pictures.push([f, b]); else if (untracked.includes(f)) texts.push([f, b.toString('utf8')]); }
  // A picture that a commit added and a later one removed or replaced can still be got back.
  const gone = [...new Set(touched)].filter(f => !read(f));
  return { names, texts, pictures, gone, log };
}
