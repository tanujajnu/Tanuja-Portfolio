// Drawings generated at build time: the hero lattice and the theme sketches.
// The lattice is a honeycomb sheet with vacancies; atoms near a vacancy are
// pulled out of place, as they are in an ion-irradiated 2D crystal.
const f = n => +n.toFixed(1);
export function lattice(W = 1200, H = 620, a = 30) {
  const vac = [[905, 150], [1075, 395], [690, 470], [500, 95]];
  const atoms = [], key = new Map(), dx = a * Math.sqrt(3);
  const shift = (x, y) => {
    let X = x, Y = y;
    for (const [vx, vy] of vac) {
      const d = Math.hypot(x - vx, y - vy) || 1, s = 11 * Math.exp(-((d / 95) ** 2));
      X += (x - vx) / d * s; Y += (y - vy) / d * s;
    }
    return [X, Y];
  };
  const base = [];
  for (let r = -1; r * a * 1.5 < H + a; r++) for (let c = -1; c * dx < W + dx; c++) {
    const x = c * dx + (r & 1 ? dx / 2 : 0), y = r * a * 1.5;
    base.push([x, y, 0], [x, y + a, 1]);
  }
  const gone = new Set(vac.map(([vx, vy]) => base.reduce((b, p, i) => Math.hypot(p[0] - vx, p[1] - vy) < Math.hypot(base[b][0] - vx, base[b][1] - vy) ? i : b, 0)));
  let bonds = '', A = '', B = '', hot = '';
  base.forEach((p, i) => {
    if (gone.has(i)) return;
    const [x, y] = shift(p[0], p[1]);
    if (p[2] === 0) base.forEach((q, j) => {
      if (q[2] !== 1 || gone.has(j) || Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - a) > .5) return;
      const [u, v] = shift(q[0], q[1]); bonds += `M${f(x)} ${f(y)}L${f(u)} ${f(v)}`;
    });
    const near = [...gone].some(g => Math.hypot(p[0] - base[g][0], p[1] - base[g][1]) < a * 1.2);
    const r = p[2] ? 2.6 : 4;
    const dot = `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
    if (near) hot += dot; else if (p[2]) B += dot; else A += dot;
  });
  return `<svg class="lattice" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path class="bond" d="${bonds}"/><path class="atom-a" d="${A}"/><path class="atom-b" d="${B}"/><path class="atom-hot" d="${hot}"/></svg>`;
}
// Repeating top views of real 2D crystals for the page edges. Each tile wraps
// seamlessly and has one missing atom with its neighbours picked out.
export function textures() {
  const W = 220, H = 381, dx = 55, a = dx / Math.sqrt(3), py = H / 4; // 4 x 4 honeycomb cells
  const honey = [], tri = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const x = c * dx + (r & 1 ? dx / 2 : 0), y = r * py / 2; honey.push([x, y, 0], [x, y + a, 1]); }
  // Borophene: a triangular sheet with a regular pattern of holes
  for (let r = 0; r < 12; r++) for (let c = 0; c < 6; c++) if ((c + (r >> 1) + (r & 1) * 2) % 3 || r % 2) tri.push([c * W / 6 + (r & 1 ? W / 12 : 0), r * H / 12, r & 1]);
  const draw = (atoms, bond, [ra, rb], [ca, cb], gone) => {
    const all = [];
    atoms.forEach((p, i) => { if (i !== gone) for (const u of [-W, 0, W]) for (const v of [-H, 0, H]) { const x = p[0] + u, y = p[1] + v; if (x > -60 && x < W + 60 && y > -60 && y < H + 60) all.push([x, y, p[2]]); } });
    let d = '', dots = '';
    all.forEach((p, i) => { for (let j = i + 1; j < all.length; j++) { const q = all[j]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < bond) d += `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`; } });
    const hole = atoms[gone];
    for (const [x, y, t] of all) { const near = hole && Math.hypot(x - hole[0], y - hole[1]) < bond; dots += `<circle cx="${f(x)}" cy="${f(y)}" r="${t ? rb : ra}" fill="url(#${near ? 'h' : t ? 'b' : 'a'})"/>`; }
    const g = (id, [l, m]) => `<radialGradient id="${id}" cx=".36" cy=".32" r=".75"><stop stop-color="${l}"/><stop offset="1" stop-color="${m}"/></radialGradient>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${g('a', ca)}${g('b', cb)}${g('h', ['#7fe0ae', '#0b7443'])}</defs><path d="${d}" fill="none" stroke="#8fb8a2" stroke-width="3"/>${dots}</svg>`;
  };
  const near = a * 1.1, green = ['#d3ebde', '#5f9f80'];
  return {
    graphene: draw(honey, near, [6.5, 6.5], [green, green], 27),
    hbn: draw(honey, near, [7.5, 6], [['#f6dccb', '#d59a78'], ['#cfe0f5', '#7197c9']], 34),
    mos2: draw(honey, near, [10, 7.5], [['#bfe6e0', '#3f9a90'], ['#fbeeb9', '#d8b650']], 21),
    borophene: draw(tri, 44, [6.5, 6.5], [green, ['#f3d9d0', '#cf8f7b']], -1)
  };
}
const curve = (fn, x0 = 10, x1 = 190, n = 90) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return `${i ? 'L' : 'M'}${f(x)} ${f(fn(x))}`; }).join('');
const lor = (x, c, w, h) => h / (1 + ((x - c) / w) ** 2);
const hex = (cx, cy, r) => 'M' + Array.from({ length: 6 }, (_, i) => { const t = Math.PI / 6 + i * Math.PI / 3; return `${f(cx + r * Math.cos(t))} ${f(cy + r * Math.sin(t))}`; }).join('L') + 'Z';
const wrap = s => `<svg class="sketch" viewBox="0 0 200 120" aria-hidden="true">${s}</svg>`;
const cells = (() => { let d = ''; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) d += hex(28 + c * 29.4 + (r & 1 ? 14.7 : 0), 22 + r * 25.5, 17); return d; })();
export const sketches = {
  '2d-materials': wrap(`<path class="s1" d="${cells}"/><path class="fill" d="${hex(101.5, 73, 17)}"/>`),
  'ion-beam': wrap(`<path class="s1" d="M10 78H190M10 92H190M10 106H190"/><path class="s2" d="M60 8V70M100 8V98M140 8V84"/><path class="fill" d="M56 70a4 4 0 1 0 8 0a4 4 0 1 0-8 0M96 98a4 4 0 1 0 8 0a4 4 0 1 0-8 0M136 84a4 4 0 1 0 8 0a4 4 0 1 0-8 0"/>`),
  'nonlinear-optics': wrap(`<path class="s1" d="M10 92H190M100 14V106"/><path class="s2" d="${curve(x => 60 - 32 * Math.exp(-(((x - 100) / 24) ** 2)) + 8)}"/><path class="s3" d="${curve(x => 68 + 95 * ((x - 100) / 28) / ((1 + ((x - 100) / 28) ** 2) * (3 + ((x - 100) / 28) ** 2)))}"/>`),
  'surface-electronics': wrap(`<path class="s1" d="M10 20H190M10 104H80M120 104H190"/><path class="s2" d="M10 58H80C100 58 100 80 120 80H190"/><path class="s3" d="M45 24V54M155 24V76"/>`),
  'nanocomposites': wrap(`<path class="s1" d="M10 86C50 70 70 100 110 84S170 76 190 86M10 98C50 82 70 112 110 96S170 88 190 98"/><path class="fill" d="M38 64a11 11 0 1 0 22 0a11 11 0 1 0-22 0M88 72a8 8 0 1 0 16 0a8 8 0 1 0-16 0M132 62a13 13 0 1 0 26 0a13 13 0 1 0-26 0"/>`),
  'light-emission': wrap(`<path class="s1" d="M10 104H190"/><path class="s2" d="${curve(x => 102 - lor(x, 42, 4, 50) - lor(x, 82, 5, 84) - lor(x, 128, 6, 38) - lor(x, 162, 5, 24))}"/>`)
};
