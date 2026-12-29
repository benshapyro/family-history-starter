// Which country and which part of it a position falls in, from the outlines in map/.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const folder = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'map'), read = f => JSON.parse(readFileSync(join(folder, f), 'utf8')), kept = new Map();
const outlines = f => { if (!kept.has(f)) kept.set(f, read(f)); return kept.get(f); };
export const index = () => outlines('index.json');
export const areasOf = country => index()[country] ? outlines('areas/' + index()[country][0] + '.json') : null;
export const world = () => outlines('world.json');

/* A ring is a list of steps in thousandths of a degree. */
const points = r => { const o = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; o.push([x / 1000, y / 1000]); } return o; };
const inside = (l, x, y) => { let on = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) on = !on; return on; };
const size = l => { let s = 0; for (let i = 0, j = l.length - 1; i < l.length; j = i++) s += l[j][0] * l[i][1] - l[i][0] * l[j][1]; return Math.abs(s); };
const gap = (l, x, y, k) => { let m = Infinity; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [ax, ay] = l[j], [bx, by] = l[i], dx = (bx - ax) * k, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * k * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot((ax - x) * k + t * dx, ay - y + t * dy)); } return m; };
/* The smallest shape that holds the point, so a small country inside a large one is found. A harbour can fall just off a simplified coast, so the nearest shape counts too. */
function find(shapes, lat, lon, reach) {
  let best = null, least = Infinity, near = null, close = reach; const k = Math.cos(lat * Math.PI / 180);
  for (const [name, rings] of shapes) for (const r of rings) { const l = points(r); if (inside(l, lon, lat)) { const s = size(l); if (s < least) { least = s; best = name; } } else if (!best) { const g = gap(l, lon, lat, k); if (g < close) { close = g; near = name; } } }
  return best || near;
}
/* The world outline leaves out some small islands, so those are looked for among the finer outlines of each country. */
const island = (lat, lon) => find(Object.keys(index()).map(c => [c, areasOf(c).flatMap(a => a[1])]), lat, lon, .5);
export function locate(lat, lon, country) { const c = country || find(world(), lat, lon, .3) || island(lat, lon) || find(world(), lat, lon, 1), a = c && areasOf(c); return { country: c, region: a ? find(a, lat, lon, 1) : null }; }
const WORDS = { Province: 'provinces', Region: 'regions', District: 'districts', State: 'states', Department: 'departments', County: 'counties', Parish: 'parishes', Prefecture: 'prefectures', Canton: 'cantons', Governorate: 'governorates' };
export const areaWords = countries => Object.fromEntries([...countries].flatMap(c => { const w = index()[c]?.[1]; return WORDS[w] ? [[c, [w.toLowerCase(), WORDS[w]]]] : []; }));
