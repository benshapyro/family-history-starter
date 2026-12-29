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
/* A picture without the squeezed-up dots that draw it, which hold short words by chance. Everything else stays: captions, names, places, and anything added at the end. A file that is not a sound PNG or JPEG is kept whole. */
export function withoutPixels(b) {
  const keep = []; let i, from = 0;
  if (b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
    for (i = 8; i + 12 <= b.length;) { const end = i + 12 + b.readUInt32BE(i), kind = b.toString('latin1', i + 4, i + 8); if (end > b.length) return b; if (kind === 'IDAT') { keep.push(b.subarray(from, i)); from = end; } i = end; if (kind === 'IEND') break; }
  } else if (b[0] === 0xff && b[1] === 0xd8) {
    for (i = 2; i + 4 <= b.length && b[i] === 0xff && b[i + 1] !== 0xd9;) { const scan = b[i + 1] === 0xda; i += 2 + b.readUInt16BE(i + 2); if (i > b.length) return b; if (!scan) continue;
      keep.push(b.subarray(from, i)); while (i < b.length && !(b[i] === 0xff && b[i + 1] !== 0 && !(b[i + 1] >= 0xd0 && b[i + 1] <= 0xd7))) i++; from = i; }
  }
  keep.push(b.subarray(from)); return Buffer.concat(keep.flatMap(x => [x, Buffer.from(' ')]));
}
