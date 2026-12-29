// Every colour on the site. A family chooses a few in settings.json. The rest are worked out here from those, so that they suit any background, light or dark.
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = l => '#' + l.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
export const isHex = c => /^#[0-9a-f]{6}$/i.test(c);
/* part of a, the rest b */
export const mix = (a, b, part) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v * part + y[i] * (1 - part))); };
const channel = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
export const light = h => { const [r, g, b] = rgb(h).map(channel); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
/* The same hue, made lighter or darker only as far as it must be to stand out from the background. */
export function reach(c, back, least, up = contrast('#ffffff', back) > contrast('#000000', back)) {
  const [r, g, b] = rgb(c).map(v => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let l = (max + min) / 2; const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  while (contrast(c, back) < least && l > 0 && l < 1) { l = Math.max(0, Math.min(1, l + (up ? .01 : -.01))); const k = (1 - Math.abs(2 * l - 1)) * s, x = k * (1 - Math.abs(h % 2 - 1)), m = l - k / 2; c = hex([[k, x, 0], [x, k, 0], [0, k, x], [0, x, k], [x, 0, k], [k, 0, x]][Math.floor(h) % 6].map(v => (v + m) * 255)); }
  return c;
}

export const BASE = { paper: '#ffffff', ink: '#1c1c1a', soft: '#62625d', rule: '#e3e3de', wash: '#f6f6f4', families: ['#094bae', '#04a19b', '#6d0b47', '#b35713', '#7a6a1c', '#4f7a34', '#a8434b', '#5a6d86'] };
const SEA = '#7593aa';
/* In order, because each may use the ones before it. The numbers give the site's own look when nothing is chosen. */
const RULES = {
  living: c => mix(c.soft, c.paper, .95), // the middle line and dots of someone in no branch
  grid: c => mix(c.ink, c.paper, .08),
  band: c => mix('#9a8450', c.paper, .13), // the shaded years behind the lifelines
  name: c => mix(c.ink, c.paper, .9), quiet: c => mix(c.ink, c.paper, .785), faint: c => reach(mix(c.ink, c.paper, .6), c.paper, 4.5), // text, from strong to faint
  line: c => mix(c.ink, c.paper, .38), field: c => mix(c.ink, c.paper, .24), // underlines and dashed edges, then the edges of form boxes
  track: c => mix(c.ink, c.paper, .066), bars: c => mix(c.ink, c.paper, .16), time: c => reach('#6b6149', c.track, 4.5), // the small charts of years
  chosen: c => mix(c.ink, c.paper, .085), edge: c => reach(mix(c.ink, c.paper, .5), c.paper, 3), // the button that is on, then the edge of a list you can open
  press: c => mix(c.ink, c.paper, .868), pressSoft: c => mix(c.paper, c.ink, .82), // a dark button under the mouse, and quieter text on one
  land: c => c.paper, sea: c => mix(SEA, c.paper, c.dark ? .26 : .13), coast: c => mix(mix(c.ink, SEA, .7), c.paper, c.dark ? .4 : .25),
  heat: c => { let p = 1; while (p > .2 && contrast(c.ink, mix('#d3c6a4', c.land, p)) < (c.dark ? 5 : 7)) p -= .05; return mix('#d3c6a4', c.land, p); }, // the land where most of the family lived
  heatEdge: c => reach('#8a8168', c.heat, 2),
  hatch: c => mix('#a08743', c.paper, .4),
  sure: c => reach('#26594a', c.paper, 4.6), sureWash: c => mix(c.dark ? c.sure : '#196941', c.paper, c.dark ? .16 : .1), sureInk: c => reach('#1d4a3c', c.sureWash, c.dark ? 6 : 4.6), // the Confirmed and Strong labels
  maybe: c => reach('#94690a', c.paper, 4.5), maybeWash: c => mix('#f2c33e', c.paper, c.dark ? .12 : .15), maybeInk: c => reach('#694a05', c.maybeWash, c.dark ? 6 : 4.6), // the Possible label
  note: c => mix('#d9c069', c.paper, .08), noteEdge: c => reach('#a9a28c', c.paper, 2),
  stage: c => c.dark ? c.paper : c.ink, stageInk: c => c.dark ? c.ink : c.paper, stageSoft: c => mix(c.stageInk, c.stage, .82), stageWash: c => mix(c.stageInk, c.stage, .13), // behind a picture that fills the screen, which is always dark
};
/* A family's colour behind a white letter: the same hue, darkened only as far as the letter needs. */
export const deep = (colour, c) => reach(colour, c.stageInk, 4.6, false);
export const NAMES = [...Object.keys(BASE), ...Object.keys(RULES)];

/* own: what the family chose. Gives back every colour the site uses. */
export function palette(own = {}) {
  if (Object.entries(own).some(([k, v]) => k === 'families' ? !Array.isArray(v) || !v.length || !v.every(isHex) : !isHex(v))) return { ...BASE, ...own }; // the build says what is wrong
  const c = { paper: BASE.paper, ...own }, dark = contrast('#ffffff', c.paper) > contrast('#000000', c.paper), plain = !own.paper; Object.defineProperty(c, 'dark', { value: dark });
  c.ink ||= dark ? '#f2f2ee' : BASE.ink; c.soft ||= plain ? BASE.soft : reach(mix(c.ink, c.paper, .7), c.paper, 4.6); c.rule ||= plain ? BASE.rule : mix(c.ink, c.paper, dark ? .16 : .12); c.wash ||= plain ? BASE.wash : mix(c.ink, c.paper, dark ? .07 : .04);
  c.families ||= BASE.families.map(x => reach(x, c.paper, dark ? 5.5 : 3));
  for (const k in RULES) c[k] ||= RULES[k](c);
  return c;
}
export const css = c => 'color-scheme:' + (c.dark ? 'dark' : 'light') + ';' + NAMES.filter(k => k !== 'families').map(k => '--' + k.replace(/[A-Z]/g, x => '-' + x.toLowerCase()) + ':' + c[k] + ';').join('') + '--shade:' + (c.dark ? '#0009' : '#0002') + ';';

/* What would be hard to see. Each is [what it is, one colour, the other, the least contrast]. */
export function hardToSee(c, lines = []) {
  const pairs = [
    ['the main text on the background', c.ink, c.paper, 7], ['the softer text on the background', c.soft, c.paper, 4.5], ['the main text on the shaded boxes', c.ink, c.wash, 7], ['the softer text on the shaded boxes', c.soft, c.wash, 4.5], ['the faint text on the background', c.faint, c.paper, 4.4],
    ['the words on a dark button', c.paper, c.ink, 4.5], ['the count on a pressed button', c.pressSoft, c.ink, 4.5], ['the words on a button under the mouse', c.paper, c.press, 4.5], ['the thin lines on the background', c.rule, c.paper, 1.15],
    ['the "Confirmed" label', c.paper, c.sure, 4.5], ['the "Strong" label', c.sureInk, c.sureWash, 4.5], ['the "Possible" label', c.maybeInk, c.maybeWash, 4.5], ['the edge of the "Possible" label', c.maybe, c.paper, 3],
    ['the names on the map\'s sea', c.ink, c.sea, 4.5], ['the names on the map\'s land', c.ink, c.land, 4.5], ['the names on the most shaded land', c.ink, c.heat, 4.5], ['the sea beside the land', c.sea, c.land, 1.08], ['the coast on the sea', c.coast, c.sea, 1.2], ['the shaded land beside the rest', c.heat, c.land, 1.4], ['the bars beside the map', c.time, c.track, 3],
    ['the words over a picture', c.stageInk, c.stage, 7],
    ...[...new Set([...c.families, ...lines])].map(x => ['the family colour ' + x + ' on the background', x, c.paper, 3])];
  return pairs.filter(([, a, b, least]) => contrast(a, b) < least).map(([what, a, b, least]) => 'settings: ' + what + ' is hard to see (' + a + ' and ' + b + ' have a contrast of ' + contrast(a, b).toFixed(1) + ', and it needs ' + least + ')');
}
