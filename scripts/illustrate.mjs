// Draws one illustration per paper from its "art" list in data/publications.json,
// e.g. ["MoS2", "ion:Ag 100 MeV", "probe"]. See README.md for the vocabulary.
// These are drawings of the material and experiment, not data from the paper.
const W = 480, H = 288;
const f = n => String(+n.toFixed(1));
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const pretty = s => s.replace(/(?<=[A-Za-z)])\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
// Atom colours: [highlight, body, shadow, radius]
const EL = {
  C: ['#aab6c2', '#51606e', '#1d262e', .34], B: ['#ffd9c7', '#f0956f', '#a14a2b', .36], N: ['#bcd4ff', '#4f7fe0', '#213f8c', .34],
  Mo: ['#c4f1ee', '#33a7a6', '#0d5558', .46], W: ['#cfd3ff', '#6d76d8', '#2d3389', .48], S: ['#fff6bf', '#f2c93d', '#a87a0c', .36],
  O: ['#ffc3b8', '#e2493b', '#8a1a13', .3], H: ['#fff', '#dfe6ea', '#93a1aa', .2], Ti: ['#e8edf2', '#9fb0c0', '#526373', .44], Sn: ['#dceee6', '#7fae9b', '#36614f', .46],
  Ga: ['#f3d3ea', '#c277ae', '#71345f', .44], As: ['#d9ccf6', '#8b6bd0', '#452c83', .42], Sb: ['#d3c3ef', '#7a58b8', '#3d2470', .46], In: ['#e9d9c9', '#b48a66', '#66452a', .48], P: ['#ffdcae', '#f0962e', '#97520a', .4],
  Si: ['#dfe3d0', '#a3ab7c', '#586036', .42], Al: ['#eceff1', '#aab6bd', '#5d6a72', .42], Cu: ['#ffd9b8', '#d9803f', '#7e3d13', .42], Y: ['#c6f0dc', '#4bb58a', '#17654a', .5], Ba: ['#d0ebb5', '#74ad43', '#38611a', .56],
  Ni: ['#d3ead8', '#6fa57c', '#2f5a3b', .42], Li: ['#ffd3e2', '#e0709a', '#87294c', .36], Ar: ['#c9f3ff', '#4fb9d8', '#155f77', .42], Xe: ['#c5e4f2', '#4a94b5', '#1b4a60', .46],
  Au: ['#fff2b8', '#e8b321', '#8f6103', .44], Ag: ['#fff', '#c3ccd4', '#6b7782', .44], Pd: ['#e6edf5', '#8fa3ba', '#465a72', .44], Fe: ['#e9b29c', '#a5502f', '#56210e', .42], Co: ['#b7cdf7', '#3f68c4', '#1b3372', .42], Mn: ['#e2c1ee', '#9553ac', '#4d2160', .42], K: ['#dccbf4', '#8f64c9', '#4b2b7c', .5], Ca: ['#d5efca', '#7fbd68', '#3e6d2c', .48], Eu: ['#c0fff0', '#25c9a4', '#0a6c57', .5]
};
// Background per material: [light corner, dark corner, ink]
const BG = {
  carbon: ['#dfe7ee', '#a9bccb', '#1d2c38'], hBN: ['#e4edfb', '#a9c1ea', '#1c2f5a'], MoS2: ['#0f4a52', '#07252d', '#e2f7f5'], WS2: ['#2f3478', '#161a45', '#e6e8ff'], borophene: ['#5a2340', '#2b0e20', '#ffe6ea'],
  TiO2: ['#f7efe0', '#dcc59b', '#46351a'], SnO2: ['#e2f0e8', '#a3c9b5', '#1c4233'], YBCO: ['#1f3b33', '#0c1b18', '#dcf5ea'], semi: ['#ece2f4', '#c1a8d8', '#3c2356'], silica: ['#e6eff2', '#a9c4cd', '#1b3b46'], bio: ['#fbe9dd', '#e8b795', '#54290f'], solution: ['#12304d', '#081826', '#dcecfb'], polymer: ['#f0f3dd', '#c6cf97', '#3a431a']
};
const GROUP = { graphene: 'carbon', GO: 'carbon', rGO: 'carbon', hBN: 'hBN', BCN: 'hBN', MoS2: 'MoS2', WS2: 'WS2', borophene: 'borophene', TiO2: 'TiO2', SnO2: 'SnO2', YBCO: 'YBCO', GaN: 'semi', GaAs: 'semi', GaSb: 'semi', InP: 'semi', Si: 'silica', SiO2: 'silica', sapphire: 'silica', phosphor: 'bio', Alq3: 'bio', protein: 'bio', DNA: 'bio', solution: 'solution', PVA: 'polymer', water: 'solution' };

function scene(id, list) {
  let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9 | 0; let t = h ^ (h >>> 13); t = Math.imul(t, 3266489909); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  for (let i = 0; i < 4; i++) rnd();
  const [mat, ...fxRaw] = list, layers = mat.split('/');
  const fx = fxRaw.map(e => { const i = e.indexOf(':'); return i < 0 ? [e, ''] : [e.slice(0, i), e.slice(i + 1)]; });
  const get = n => fx.find(e => e[0] === n)?.[1], has = n => fx.some(e => e[0] === n);
  const group = GROUP[layers[0]]; if (!group) throw new Error(`unknown material "${layers[0]}"`);
  const [c0, c1, ink] = BG[group], dark = parseInt(c0.slice(1, 3), 16) < 128;
  const yaw = (rnd() - .5) * .9, sp = .4 + rnd() * .14, cp = Math.sqrt(1 - sp * sp), S = 21, ox = W / 2, oy = 186;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), used = new Set(), items = [], over = [], under = [];
  const P = (x, y, z) => { const X = x * cy - y * sy, Y = x * sy + y * cy, k = 1 + Y * .028; return [ox + X * S * k, oy + (Y * sp - z * cp) * S * k, Y, k]; };
  const atom = (e, x, y, z, m = 1, o = 1) => { const [u, v, d, k] = P(x, y, z); if (u < -14 || u > W + 14 || v > H + 14) return; used.add(e); items.push([d + z * .12, `<circle cx="${f(u)}" cy="${f(v)}" r="${f(EL[e][3] * S * k * m)}" fill="url(#${e})"${o < 1 ? ` opacity="${o}"` : ''}/>`]); };
  const bond = (a, b) => { const p = P(...a), q = P(...b); if (Math.max(p[0], q[0]) < 0 || Math.min(p[0], q[0]) > W) return; items.push([(p[2] + q[2]) / 2 + (a[2] + b[2]) * .06 - .3, `<path d="M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}" class="b"/>`]); };
  const ball = (x, y, z, r, e, extra = '') => { const [u, v, d, k] = P(x, y, z); used.add(e); items.push([d + .4 + z * .12, `<ellipse cx="${f(u)}" cy="${f(v + r * S * k * .93)}" rx="${f(r * S * k * .9)}" ry="${f(r * S * k * .28)}" fill="#000" opacity=".22"/><circle cx="${f(u)}" cy="${f(v)}" r="${f(r * S * k)}" fill="url(#${e})"/>${extra}`]); return [u, v, r * S * k]; };
  const label = (x, y, s, a = 'middle', size = 14) => over.push(`<text x="${f(x)}" y="${f(y)}" text-anchor="${a}" font-size="${size}">${esc(pretty(s))}</text>`);
  const wave = (x, y, ang, len, col, amp = 5, w = 2.4) => { let d = ''; const n = Math.round(len / 2.5); for (let i = 0; i <= n; i++) { const t = i / n * len, o = Math.sin(t / 4.2) * amp * Math.min(1, (len - t) / 14); d += `${i ? 'L' : 'M'}${f(t)} ${f(o)}`; } return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"><path d="${d}"/><path d="M${f(len - 7)} -5L${f(len + 3)} 0L${f(len - 7)} 5"/></g>`; };
  const glow = (x, y, r, col, o = .8) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${col}" opacity="${o}" filter="url(#blur)"/>`;

  // Where ions strike, and the damage they leave in the lattice
  const probe = has('probe'), ions = has('ion') || has('track');
  const hits = !ions ? [] : (probe ? [[-6.2, .6], [-2.6, -1.3]] : [[-6 + rnd(), .8], [-.4 + rnd(), -1.2], [5 + rnd(), 1]]);
  const wound = has('track') ? 1.7 : 1.15;
  const shift = (x, y, z) => { for (const [a, b] of hits) { const d = Math.hypot(x - a, y - b) || .01; if (d < wound) return null; const s = .5 * Math.exp(-((d - wound) ** 2) / 1.6); x += (x - a) / d * s; y += (y - b) / d * s; z += s * .5 * (rnd() - .2); } return [x, y, z]; };
  const strain = has('strain') ? .7 : 0, phase = rnd() * 6, ripple = (x, y) => (.16 + strain) * Math.sin(x * .55 + phase) * Math.cos(y * .4) ;
  const melt = has('amorphous');

  const sheet = (kind, z0) => {
    const a = 1.05, dx = a * Math.sqrt(3), pts = [];
    if (kind === 'borophene') {
      for (let r = -7; r <= 7; r++) for (let c = -9; c <= 9; c++) { if (((r + 14) % 3 === 1) && ((c + r + 30) % 3 === 0)) continue; pts.push([c * 1.5 + (r & 1 ? .75 : 0), r * 1.25, ((r & 1) ? .22 : -.12), 'B']); }
    } else for (let r = -5; r <= 5; r++) for (let c = -8; c <= 8; c++) { const x = c * dx + (r & 1 ? dx / 2 : 0), y = r * a * 1.5; pts.push([x, y, 0, 0], [x, y + a, 0, 1]); }
    const tmd = kind === 'MoS2' || kind === 'WS2', M = kind === 'WS2' ? 'W' : 'Mo', out = [];
    for (const [x, y, z, t] of pts) {
      const q = shift(x, y, z); if (!q) continue;
      let zz = z0 + q[2] + ripple(q[0], q[1]); let [u, v] = q;
      if (melt && x > -1) { const k = Math.min(1, (x + 1) / 5) * .75; u += (rnd() - .5) * k * 1.7; v += (rnd() - .5) * k * 1.7; zz += (rnd() - .5) * k * 1.3; }
      if (tmd) { if (t) { atom('S', u, v, zz + .62, 1); atom('S', u, v, zz - .62, 1); out.push([u, v, zz + .62, t], [u, v, zz - .62, t]); } else { atom(M, u, v, zz); out.push([u, v, zz, t]); } continue; }
      let e = kind === 'borophene' ? 'B' : kind === 'hBN' ? (t ? 'N' : 'B') : 'C';
      if (kind === 'BCN') e = x < -3.2 ? 'C' : x > 3.2 ? (t ? 'N' : 'B') : rnd() < .45 ? 'C' : t ? 'N' : 'B';
      if (get('dope') && rnd() < .1) e = get('dope');
      atom(e, u, v, zz, get('dope') === e ? 1.3 : 1); out.push([u, v, zz, t]);
      const ox = kind === 'GO' ? .17 : kind === 'rGO' ? .05 : 0;
      if (rnd() < ox) { atom('O', u, v, zz + .75); bond([u, v, zz], [u, v, zz + .75]); if (rnd() < .5) atom('H', u + .3, v, zz + 1.1); }
    }
    const lim = kind === 'borophene' ? 1.75 : tmd ? 1.5 : 1.35;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const p = out[i], q = out[j]; if (Math.abs(p[0] - q[0]) > lim || Math.abs(p[1] - q[1]) > lim) continue; if ((kind === 'borophene' || p[3] !== q[3]) && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < lim) bond(p, q); }
  };
  const slab = (kind, z0, depth = 3) => {
    const pick = { TiO2: ['Ti', 'O', 'O'], SnO2: ['Sn', 'O', 'O'], GaN: ['Ga', 'N'], GaAs: ['Ga', 'As'], GaSb: ['Ga', 'Sb'], InP: ['In', 'P'], Si: ['Si', 'Si'], sapphire: ['Al', 'O', 'O'], phosphor: ['K', 'O', 'Ca', 'O', 'S'], SiO2: ['Si', 'O', 'O'] }[kind], disorder = kind === 'SiO2' ? .8 : melt ? .7 : 0, g = 1.22;
    for (let k = 0; k < depth; k++) for (let r = -3; r <= 3; r++) for (let c = -7; c <= 7; c++) {
      const e = kind === 'YBCO' ? [['Cu', 'O'], ['Ba', 'O'], ['Y', 'Cu']][k % 3][(r + c + 20) % 2] : pick[(c + r * 2 + k + 40) % pick.length];
      if (k && r < 2 && Math.abs(c) < 6 && !hits.length) continue;
      const q = shift(c * g, r * g, 0); if (!q) continue;
      const d = disorder * (melt && kind !== 'SiO2' ? Math.max(0, Math.min(1, (c + 1) / 4)) : 1);
      const x = q[0] + (rnd() - .5) * d, y = q[1] + (rnd() - .5) * d, z = z0 + q[2] - k * g + (rnd() - .5) * d + ripple(q[0], q[1]) * (strain ? .7 : 0);
      atom(e, x, y, z, 1.18);
    }
  };
  const liquid = () => { under.push(`<rect x="60" y="70" width="360" height="170" rx="16" fill="#7fc4ff" opacity=".13"/><path d="M60 84Q150 76 240 84T420 84" fill="none" stroke="#bfe3ff" stroke-width="2" opacity=".7"/><rect x="60" y="56" width="360" height="184" rx="16" fill="none" stroke="#d6ecff" stroke-width="2.5" opacity=".55"/>`); };
  const chains = (col, n = 6) => { for (let i = 0; i < n; i++) { let d = '', y = 150 + i * 20 + rnd() * 8, p = rnd() * 6; for (let x = -10; x <= W + 10; x += 8) d += `${d ? 'L' : 'M'}${x} ${f(y + Math.sin(x / 26 + p) * 11 + Math.sin(x / 11 + p) * 4)}`; under.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" opacity="${f(.4 + i * .08)}"/><path d="${d}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".45"/>`); } };
  const flat = ['graphene', 'GO', 'rGO', 'hBN', 'BCN', 'MoS2', 'WS2', 'borophene'];
  layers.slice().reverse().forEach((l, i, all) => {
    const z = all.length > 1 ? (i ? 1.5 : -1.1) : 0;
    if (flat.includes(l)) sheet(l, z);
    else if (l === 'solution' || l === 'water') liquid();
    else if (l === 'PVA') chains('#a9b56a');
    else if (l === 'protein') { for (let k = 0; k < 9; k++) { const t = k / 9 * Math.PI * 2, x = 240 + Math.cos(t) * 92, y = 158 + Math.sin(t) * 58; under.push(`<path d="M${f(x)} ${f(y)}q${f(30 - rnd() * 60)} ${f(-40 + rnd() * 20)} ${f(20 - rnd() * 40)} ${f(18 + rnd() * 20)}t${f(-Math.sin(t) * 46)} ${f(Math.cos(t) * 40)}" fill="none" stroke="${k % 2 ? '#c96f4a' : '#e0996f'}" stroke-width="13" stroke-linecap="round" opacity=".85"/>`); } }
    else if (l === 'DNA') { for (const s of [0, Math.PI]) { let d = ''; for (let x = -10; x <= W + 10; x += 6) d += `${d ? 'L' : 'M'}${x} ${f(170 + Math.sin(x / 34 + s) * 44)}`; under.push(`<path d="${d}" fill="none" stroke="${s ? '#4f7fb8' : '#c96f4a'}" stroke-width="8"/>`); } for (let x = 6; x < W; x += 15) { const y = Math.sin(x / 34) * 44; under.unshift(`<path d="M${x} ${f(170 + y)}V${f(170 - y)}" stroke="#a98263" stroke-width="3.5" opacity=".7"/>`); } }
    else if (l === 'Alq3') { for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) { const x = 30 + c * 72 + (r % 2) * 34, y = 150 + r * 50, t = rnd() * 120; under.push(`<g transform="translate(${f(x)} ${y}) rotate(${f(t)})">${[0, 120, 240].map(a => `<g transform="rotate(${a})"><path d="M0 0V-9" stroke="#7a5236" stroke-width="3"/><path d="M0 -9l8 5v9l-8 -5zM0 -9l-8 -5v-9l8 5z" transform="translate(0 -9)" fill="#d9a441" stroke="#7a5236" stroke-width="1.5"/></g>`).join('')}<circle r="6" fill="#aab6bd" stroke="#5d6a72" stroke-width="1.5"/></g>`); } }
    else slab(l, z);
  });
  const top = layers.length > 1 ? 1.5 : 0, base = flat.includes(layers[0]) ? (/S2/.test(layers[0]) ? .95 : .3) : .6;

  // Particles on or in the material
  const spots = (n, free) => Array.from({ length: n }, (_, i) => { const t = (i + .5) / n; return free ? [110 + t * 260 + (rnd() - .5) * 24, 118 + ((i * 47) % 100) ] : [-8.2 + t * 16.4 + (rnd() - .5), -2.6 + ((i * 2.7 + rnd()) % 5.2)]; });
  const fluid = ['solution', 'water', 'protein', 'DNA', 'PVA', 'Alq3'].includes(layers[0]);
  const sphere = (x, y, r, e) => { used.add(e); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${e})"/>`; };
  for (const [k, v] of fx) {
    const n = +(v.match(/x(\d+)$/)?.[1] || (k === 'qd' ? 11 : 6)), es = v.replace(/ ?x\d+$/, '').split('+');
    if (k === 'np') { if (fluid) spots(n, true).forEach(([x, y], i) => over.push(sphere(x, y, 13 + rnd() * 7, es[i % es.length]))); else spots(n).forEach(([x, y], i) => { const r = .8 + rnd() * .55; ball(x, y, top + base + r * .85, r, es[i % es.length]); }); }
    if (k === 'qd') spots(n).forEach(([x, y]) => { const [u, w, d, q] = P(x, y, top + base + .4); items.push([d + .3, glow(u, w, 12 * q, v.split('#')[1] ? '#' + v.split('#')[1] : '#7dffd8', .75)]); ball(x, y, top + base + .4, .38, es[0].split('#')[0]); });
    if (k === 'grains') spots(9).forEach(([x, y]) => { const r = .55 + rnd() * .9, [u, w, d, q] = P(x, y, top + base + r * .5), m = 7, p0 = rnd(); let pts = ''; for (let i = 0; i < m; i++) { const t = (i + p0) / m * Math.PI * 2, s = r * S * q * (.85 + rnd() * .3); pts += `${f(u + Math.cos(t) * s)},${f(w + Math.sin(t) * s * .85)} `; } used.add(es[0]); items.push([d + .5, `<polygon points="${pts}" fill="url(#${es[0]})" stroke="${EL[es[0]][2]}" stroke-width="1.5" stroke-linejoin="round"/>`]); });
    if (k === 'coreshell') spots(4).forEach(([x, y]) => { const r = 1.45, z = top + base + r; const [u, w, R] = ball(x, y, z, r, es[1]); const d = P(x, y, z)[2]; used.add(es[0]); items.push([d + .9, `<path d="M${f(u)} ${f(w)}V${f(w - R)}A${f(R)} ${f(R)} 0 0 1 ${f(u + R)} ${f(w)}Z" fill="${EL[es[1]][2]}"/><circle cx="${f(u)}" cy="${f(w)}" r="${f(R * .62)}" fill="url(#${es[0]})"/>`]); });
    if (k === 'cluster') { const pts = [[0, 0], [15, 5], [-14, 6], [6, -14], [-8, -12], [2, 15], [-22, -6], [20, -9], [14, 19], [-14, 20]]; const at = v.includes('x') ? [[120, 128], [250, 190], [372, 126]] : [[240, 158]]; at.forEach(([x, y]) => { over.push(glow(x, y, 46, v.split('#')[1] ? '#' + v.split('#')[1].split(' ')[0] : '#6db3ff', .65)); pts.forEach(([a, b]) => over.push(sphere(x + a, y + b, 10, es[0].split('#')[0]))); }); }
  }
  // Loose atoms of a dopant or adsorbate
  if (get('adsorb')) for (const [x, y] of spots(9)) { const z = top + base + .8 + rnd() * 2.6; atom(get('adsorb'), x, y, z, 1.25); atom(get('adsorb'), x + .55, y, z + .1, 1.25); }
  if (get('implant')) for (let i = 0; i < 12; i++) { const x = -8 + rnd() * 16, y = -3 + rnd() * 6; atom(get('implant'), x, y, top + (rnd() - .5) * .8, 1.35); }

  // Ion tracks
  const main = [];
  if (ions) { const [sym] = (get('ion') || 'Ag').split(' '); hits.forEach(([a, b], i) => {
    const [u, v, d] = P(a, b, top), lean = 26 - i * 5, len = v + 20, col = dark ? '#ffd27a' : '#e2621b', e = EL[sym] ? sym : 'Ag'; used.add(e);
    items.push([d - .5, glow(u, v, 24, col, .8)]);
    if (has('track') || !flat.includes(layers[0])) items.push([d + 9, `<path d="M${f(u)} ${f(v)}l${f(-lean * .4)} ${f(H - v)}" stroke="${col}" stroke-width="9" opacity=".35" stroke-linecap="round"/><path d="M${f(u)} ${f(v)}l${f(-lean * .4)} ${f(H - v)}" stroke="#fff" stroke-width="2" opacity=".7"/>`]);
    main.push(`<path d="M${f(u + lean * 1.7)} ${f(v - len)}L${f(u)} ${f(v)}" stroke="url(#beam)" stroke-width="9" stroke-linecap="round"/><path d="M${f(u + lean * .85)} ${f(v - len / 2)}L${f(u)} ${f(v)}" stroke="#fff" stroke-width="2" opacity=".85"/>`);
    const t = .52 + i * .1; main.push(glow(u + lean * 1.7 * t, v - len * t, 15, col, .7) + sphere(u + lean * 1.7 * t, v - len * t, 9.5, e));
    for (let j = 0; j < 4; j++) { const t2 = -2.6 + j * .75 + rnd() * .4, r = 22 + rnd() * 20, el = { YBCO: 'O', MoS2: 'S', WS2: 'S', hBN: 'B', GaN: 'N', TiO2: 'O', SnO2: 'O' }[layers[0]] || 'C'; if (!has('electrons')) main.push(sphere(u + Math.cos(t2) * r, v + Math.sin(t2) * r * .8, 3.6, ['graphene', 'GO', 'rGO', 'MoS2', 'WS2', 'hBN', 'YBCO', 'GaN', 'TiO2', 'SnO2'].includes(layers[0]) ? el : e)); }
    if (has('electrons')) for (let j = 0; j < 9; j++) { const t2 = j / 9 * 6.28 + rnd() * .3, r = 34 + rnd() * 22; main.push(`<path d="M${f(u + Math.cos(t2) * 13)} ${f(v + Math.sin(t2) * 7)}L${f(u + Math.cos(t2) * r)} ${f(v + Math.sin(t2) * r * .5)}" stroke="#7fe3ff" stroke-width="1.6" stroke-dasharray="3 3"/><circle cx="${f(u + Math.cos(t2) * r)}" cy="${f(v + Math.sin(t2) * r * .5)}" r="3.4" fill="#7fe3ff"/>`); }
  }); }

  // Light, heat, fields, probe
  if (has('laser')) { const L = get('laser'), col = /532/.test(L) ? '#38e07b' : /405/.test(L) ? '#9b6bff' : '#ff4d5e', x = fluid ? 240 : P(0, 0, top)[0], y = fluid ? 158 : P(0, 0, top + base)[1];
    if (fluid) main.push(`<path d="M-10 140L240 152L490 104V212L240 164L-10 176Z" fill="${col}" opacity=".5"/><path d="M-10 158H490" stroke="#fff" stroke-width="2" opacity=".7"/>`);
    else { items.push([-.2, glow(x, y, 40, col, .9)]); main.push(`<path d="M${f(x - 46)} -10L${f(x - 5)} ${f(y)}H${f(x + 5)}L${f(x + 46)} -10Z" fill="url(#las)"/><path d="M${f(x)} -10V${f(y)}" stroke="#fff" stroke-width="2" opacity=".75"/><style>.lz{stop-color:${col}}</style>`); }
    label(fluid ? 96 : x + 58, fluid ? 40 : 26, L, fluid ? 'middle' : 'start'); }
  if (has('rings')) for (let i = 1; i < 6; i++) main.push(`<ellipse cx="432" cy="158" rx="${i * 6}" ry="${i * 15}" fill="none" stroke="#7dffae" stroke-width="${f(4 - i * .5)}" opacity="${f(1.05 - i * .15)}"/>`);
  if (has('light')) { const lx = ions ? 250 : 28; const uv = get('light') === 'UV', cs = uv ? ['#8a5cff', '#6b46e0', '#a98bff'] : ['#ffb224', '#41b35d', '#e8503a']; cs.forEach((c, i) => main.push(wave(lx + i * 44, 18 + i * 5, 52, 96, c))); label(lx + 142, 28, uv ? 'UV light' : get('light') || 'Visible light', 'start'); }
  if (has('emit')) { const c = get('emit') || '#ff5d73', n = fluid ? [[240, 150]] : [[-3.4, -.4], [3.2, .8]].map(([a, b]) => P(a, b, top + base)); n.forEach(([x, y]) => { main.push(glow(x, y, 26, c, .9), `<circle cx="${f(x)}" cy="${f(y)}" r="5" fill="#fff"/>`, wave(x + 5, y - 12, -62, 88, c)); }); }
  if (has('fret')) { const [d, a] = get('fret').split('>'); main.push(glow(330, 86, 28, a, .8), `<g transform="translate(330 86)" fill="${a}" stroke="#fff" stroke-width="1.5"><path d="M0 -13l11 6.5v13L0 13l-11 -6.5v-13z"/><path d="M22 -13l11 6.5v13L22 13l-11 -6.5v-13z"/></g>`, `<path d="M258 ${fluid ? 132 : 150}Q280 70 312 80" fill="none" stroke="${d}" stroke-width="4" stroke-dasharray="7 6" stroke-linecap="round"/><path d="M302 70l13 11l-16 7" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`); }
  if (has('dye')) { const [a, b] = get('dye').split('>'), mol = (x, y, c, t) => `<g transform="translate(${x} ${y}) rotate(${t})" fill="${c}" stroke="#fff" stroke-opacity=".8" stroke-width="1.4"><path d="M0 -11l9.5 5.5v11L0 11l-9.5 -5.5v-11z"/><path d="M19 -11l9.5 5.5v11L19 11l-9.5 -5.5v-11z"/><path d="M-19 -11l9.5 5.5v11L-19 11l-9.5 -5.5v-11z"/></g>`; main.push(mol(250, 58, a, -14), mol(318, 92, a, 18)); if (b) { main.push(`<path d="M352 74h34m-9 -7l10 7l-10 7" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`); for (let i = 0; i < 8; i++) main.push(`<circle cx="${f(406 + rnd() * 52)}" cy="${f(40 + rnd() * 66)}" r="${f(3 + rnd() * 3)}" fill="${b}" stroke="#fff" stroke-width="1"/>`); } else main.push(mol(400, 52, a, 40)); }
  if (has('heat')) { under.push(`<ellipse cx="240" cy="${H + 6}" rx="230" ry="66" fill="#ff5a1f" opacity=".6" filter="url(#blur)"/>`); for (let i = 0; i < 5; i++) { const x = 84 + i * 78; main.push(`<path d="M${x} 116c-11 -13 11 -21 0 -34s11 -21 0 -34" fill="none" stroke="#ff6a2b" stroke-width="3.4" stroke-linecap="round" opacity=".85"/>`); } if (get('heat')) label(456, 28, get('heat'), 'end'); }
  if (has('microwave')) { for (let i = 0; i < 5; i++) main.push(`<path d="M${40 + i * 26} 22a${70 + i * 24} ${70 + i * 24} 0 0 1 -${22 + i * 8} ${70 + i * 12}" fill="none" stroke="${dark ? '#ffd27a' : '#c2571a'}" stroke-width="3.2" stroke-linecap="round" opacity="${f(1 - i * .15)}"/>`); label(170, 30, 'Microwaves', 'start'); }
  if (has('magnet')) { [[-1, 0], [0, 0], [1, 0]].forEach(([i]) => { const x = 240 + i * 128; main.push(`<path d="M${x} 96V34m-9 12l9 -13l9 13" fill="none" stroke="#e2493b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`); }); under.push(`<g fill="none" stroke="${ink}" stroke-width="1.6" opacity=".28"><path d="M60 290C0 120 130 10 240 10S480 120 420 290"/><path d="M130 290C90 160 160 54 240 54S390 160 350 290"/></g>`); }
  if (has('probe')) { const [x, y] = P(hits.length ? 4.6 : 1.4, .2, top + base + .5), y1 = y - 9; for (let i = 1; i < 4; i++) main.push(`<ellipse cx="${f(x)}" cy="${f(y1 + 7)}" rx="${i * 15}" ry="${i * 5}" fill="none" stroke="${dark ? '#ffd27a' : '#0b7443'}" stroke-width="2.2" opacity="${f(1.1 - i * .25)}"/>`); main.push(`<path d="M${f(x - 34)} -10L${f(x - 3)} ${f(y1 - 3)}Q${f(x)} ${f(y1 + 2)} ${f(x + 3)} ${f(y1 - 3)}L${f(x + 34)} -10Z" fill="url(#tip)"/>`); label(x + 42, 26, 'Kelvin probe', 'start', 13); }
  if (has('strain')) { const a = get('strain') === 'in' ? 'M348 265h18m-6 -6l7 6l-7 6M458 265h-18m6 -6l-7 6l7 6' : 'M366 265h-18m6 -6l-7 6l7 6M440 265h18m-6 -6l7 6l-7 6'; over.push(`<rect x="338" y="248" width="130" height="32" rx="16" fill="${c0}" opacity=".9"/><path d="${a}" fill="none" stroke="${dark ? '#ffd27a' : '#c2410c'}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`); label(403, 270, 'strain'); }
  if (has('charge')) { const y = P(0, 0, top + base)[1]; [[150, 1], [300, -1]].forEach(([x, s], i) => main.push(`<path d="M${x} ${f(y - 22)}q30 -46 60 0" fill="none" stroke="${dark ? '#8ff0ff' : '#1463c4'}" stroke-width="3" stroke-dasharray="6 5"/><circle cx="${x + 30}" cy="${f(y - 45)}" r="9" fill="${dark ? '#8ff0ff' : '#1463c4'}"/><path d="M${x + 26} ${f(y - 45)}h8" stroke="${dark ? '#08252d' : '#fff'}" stroke-width="2.4"/>`)); }
  if (has('electrode')) { main.push(`<g transform="translate(-272 0)"><path d="M330 40h96v26h-96z" fill="#24303a"/><path d="M340 66Q330 120 262 158M416 66Q440 130 420 176" fill="none" stroke="#24303a" stroke-width="3.5"/><path d="M338 56l14 0l6 -9l8 13l7 -8h44" fill="none" stroke="#5fe3a1" stroke-width="2.4"/></g>`); }
  if (has('cold')) for (const [x, y, s] of [[60, 60, 15], [420, 78, 18], [250, 34, 11]]) main.push(`<g transform="translate(${x} ${y})" stroke="#bfeaff" stroke-width="2.4" stroke-linecap="round">${[0, 60, 120].map(r => `<path transform="rotate(${r})" d="M0 ${-s}V${s}M${-s / 3} ${-s * .8}L0 ${-s * .5}L${s / 3} ${-s * .8}M${-s / 3} ${s * .8}L0 ${s * .5}L${s / 3} ${s * .8}"/>`).join('')}</g>`);
  if (has('ion')) { const s = get('ion'); label(18, 28, EL[s.split(' ')[0]] && !/ions/.test(s) ? s.replace(/^(\S+)/, '$1 ions,').replace(/,$/, '') : s, 'start'); }
  if (has('text')) label(456, has('heat') || has('probe') ? 50 : 28, get('text'), 'end');
  const name = get('name') || layers.map(l => ({ solution: '', water: '', graphene: 'Graphene', borophene: 'Borophene', sapphire: 'Sapphire', phosphor: '', protein: '', DNA: 'DNA' }[l] ?? l)).filter(Boolean).join(' / ');
  if (name) over.push(`<rect x="8" y="${H - 40}" width="${f(pretty(name).length * 9.6 + 24)}" height="32" rx="16" fill="${c0}" opacity=".9"/><text x="18" y="${H - 17.5}" font-size="18" font-weight="700" class="nm">${esc(pretty(name))}</text>`);

  items.sort((a, b) => a[0] - b[0]);
  const grads = [...used].map(e => `<radialGradient id="${e}" cx=".36" cy=".3" r=".75"><stop stop-color="${EL[e][0]}"/><stop offset=".5" stop-color="${EL[e][1]}"/><stop offset="1" stop-color="${EL[e][2]}"/></radialGradient>`).join('');
  const bc = dark ? '#ffd27a' : '#e2621b';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="${c0}"/><stop offset="1" stop-color="${c1}"/></linearGradient><linearGradient id="beam" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="190"><stop stop-color="${bc}" stop-opacity="0"/><stop offset="1" stop-color="${bc}"/></linearGradient><linearGradient id="las" x2="0" y2="1"><stop class="lz" stop-opacity=".2"/><stop class="lz" offset="1" stop-opacity=".9"/></linearGradient><linearGradient id="tip"><stop stop-color="#59636d"/><stop offset=".4" stop-color="#eef2f5"/><stop offset="1" stop-color="#4b545d"/></linearGradient><filter id="blur" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="8"/></filter>${grads}</defs><style>text{font-family:"Source Sans 3","Segoe UI",Helvetica,Arial,sans-serif;font-weight:600;fill:${ink}}.nm,text{paint-order:stroke;stroke:${c0};stroke-width:4px;stroke-linejoin:round}.b{stroke:${dark ? '#d8e6e6' : '#5a6874'};stroke-width:2.6;opacity:.55}</style><rect width="${W}" height="${H}" fill="url(#bg)"/>${under.join('')}${items.map(i => i[1]).join('')}${main.join('')}${over.join('')}</svg>`;
}

// A sensible scene for papers that have no "art" entry yet
function guess(p) {
  const t = p.title.replace(/<[^>]+>/g, ''), m = [[/MoS2|molybdenum/i, 'MoS2'], [/WS2|tungsten/i, 'WS2'], [/borophene/i, 'borophene'], [/BCN|carbon nitride/i, 'BCN'], [/hBN|boron nitride/i, 'hBN'], [/rGO|reduced graphene/i, 'rGO'], [/GO\b|graphene oxide/i, 'GO'], [/graphene/i, 'graphene'], [/TiO2|titan/i, 'TiO2'], [/SnO2|tin oxide/i, 'SnO2']].find(([r]) => r.test(t));
  const out = [m ? m[1] : 'graphene'];
  if (/irradiat|ion beam|heavy ion|implant/i.test(t)) out.push('ion:Ag');
  if (/work function|fermi|kelvin|surface potential/i.test(t)) out.push('probe');
  if (/nonlinear|laser/i.test(t)) out.push('laser:Laser');
  if (/photocataly/i.test(t)) out.push('light');
  if (/anneal/i.test(t)) out.push('heat');
  if (/emission|luminesc/i.test(t)) out.push('emit:#ff5d73');
  return out;
}
export const illustrate = p => scene(p.id, p.art?.length ? p.art : guess(p));
