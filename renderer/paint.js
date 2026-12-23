// Painter's toolbox. Scenes paint their solid objects once per size and seed; the shader then
// lights and animates them. That keeps detailed scenery as cheap as a texture lookup.

export function random(seed) {
  let a = (seed * 4294967295) >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.in = (lo, hi) => lo + (hi - lo) * r();
  r.pick = (list) => list[Math.floor(r() * list.length)];
  return r;
}

/** Virtual canvas: 1000 units high, `w` units wide, y down. */
export function paintArt(scene, aspect, height, seed) {
  const w = 1000 * aspect, k = height / 1000, spots = new Float32Array(64);
  const make = (wanted, cw = w, ch = 1000, base) => {
    if (!wanted) return null;
    const c = document.createElement("canvas");
    c.width = Math.round(cw * k);
    c.height = Math.round(ch * k);
    const g = c.getContext("2d");
    g.scale(k, k);
    if (base) { g.fillStyle = base; g.fillRect(0, 0, cw, ch); }
    g.lineJoin = g.lineCap = "round";
    return g;
  };
  const a = scene.art;
  const layers = [0, 1, 2].map((i) => make(a && i < a.layers));
  const glow = make(a?.glow, w, 1000, "#000");
  const sprites = make(a?.sprites, 1024, 256);
  let n = 0;
  a?.paint({
    layers, glow, sprites, w, h: 1000, R: random(seed),
    /** Hand a position to the shader (x, y in units, two free numbers). */
    spot: (x, y, p = 0, q = 0) => { if (n < 16) spots.set([x / w, 1 - y / 1000, p, q], 4 * n++); },
  });
  return { canvases: [...layers, glow, sprites].map((g) => g?.canvas ?? null), spots };
}

export const poly = (g, pts, fill) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
};
export const line = (g, pts, color, width) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
};
export const disc = (g, x, y, rx, ry, fill, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, 7);
  g.fillStyle = fill;
  g.fill();
};
export const ramp = (g, x0, y0, x1, y1, ...stops) => {
  const r = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => r.addColorStop(i / (stops.length - 1), c));
  return r;
};
export const halo = (g, x, y, r, color, power = 1) => {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, color);
  f.addColorStop(0.25, tint(color, 0.45 * power));
  f.addColorStop(1, tint(color, 0));
  const op = g.globalCompositeOperation;
  g.globalCompositeOperation = "lighter";
  disc(g, x, y, r, r, f);
  g.globalCompositeOperation = op;
};
export const tint = (hex, a) => hex.slice(0, 7) + Math.round(Math.min(1, a) * 255).toString(16).padStart(2, "0");
/** Mix two hex colours. */
export const mix = (a, b, t) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");

/** Paint only where something already is. */
export const onto = (g, fn) => {
  g.save();
  g.globalCompositeOperation = "source-atop";
  fn();
  g.restore();
};
/** Speckle existing paint so large faces do not look like flat vector art. */
export function grain(g, R, x, y, w, h, n, colors, size = 6) {
  onto(g, () => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = R.in(0.05, 0.22);
      const s = R() * R() * size + 0.8;
      disc(g, x + R() * w, y + R() * h, s * R.in(1, 3), s, R.pick(colors), R.in(-0.5, 0.5));
    }
  });
}
/** Jagged line between two points (midpoint displacement). */
export function jag(R, a, b, rough, depth = 5) {
  let pts = [a, b];
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [p, q] = [pts[i], pts[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      next.push(p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + (R() - 0.5) * l * rough]);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
  }
  return pts;
}
/** Mountain with a lit and a shaded side; `cap` paints snow, `cuts` quarry terraces. */
export function mountain(g, R, x, base, w, h, { lit, dark, cap, capAt = 0.45, rough = 0.5 }) {
  const top = [x + R.in(-0.06, 0.06) * w, base - h];
  const L = jag(R, [x - w / 2, base], top, rough), S = jag(R, top, [x + w / 2, base], rough);
  poly(g, [...L, ...S], lit);
  g.save();
  poly(g, [...L, ...S]);
  g.clip();
  // Ridges run down from the top; right of each ridge lies shadow.
  for (let i = 0; i < 7; i++) {
    const t = i / 6, end = [x - w * 0.42 + w * 0.9 * t, base + 5];
    const from = i === 3 ? top : [top[0] + (end[0] - top[0]) * R.in(0.05, 0.3), top[1] + h * R.in(0.08, 0.35)];
    const ridge = jag(R, from, end, 0.7, 4);
    g.globalAlpha = i === 3 ? 1 : 0.6;
    poly(g, [...ridge, [end[0] + w * R.in(0.07, 0.2), base + 5]], dark);
  }
  g.globalAlpha = 1;
  if (cap) {
    const low = [];
    for (let i = 0; i <= 26; i++) low.push([x + w / 2 - (w * i) / 26, base - h * (1 - capAt) + R.in(-0.13, 0.13) * h]);
    g.globalCompositeOperation = "soft-light";
    poly(g, [[x - w / 2, base - h * 1.2], [x + w / 2, base - h * 1.2], ...low], "#ffffff");
    g.globalCompositeOperation = "source-atop";
    g.globalAlpha = 0.8;
    poly(g, [[x - w / 2, base - h * 1.2], [x + w / 2, base - h * 1.2], ...low], cap[0]);
    poly(g, [top, ...S.filter((p) => p[1] < base - h * (1 - capAt * 0.8)), ...jag(R, [x + w * 0.16, base - h * (1 - capAt)], top, 0.8, 4)], cap[1]);
  }
  g.restore();
}
/** Recursive tree. `leaf(x, y, size)` is called at the twig ends. */
export function tree(g, R, x, y, len, angle, width, depth, color, leaf, bend = 0.5) {
  const x2 = x + Math.cos(angle) * len, y2 = y + Math.sin(angle) * len;
  const mx = (x + x2) / 2 + R.in(-0.12, 0.12) * len, my = (y + y2) / 2 + R.in(-0.12, 0.12) * len;
  g.strokeStyle = color(depth);
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(mx, my, x2, y2);
  g.stroke();
  if (depth <= 0) return leaf?.(x2, y2, len);
  const n = depth > 3 ? 2 : R() < 0.5 ? 2 : 3;
  for (let i = 0; i < n; i++)
    tree(g, R, x2, y2, len * R.in(0.66, 0.84), angle + (i - (n - 1) / 2) * bend * 1.5 + R.in(-0.25, 0.25), width * 0.66, depth - 1, color, leaf, bend);
  if (depth < 3) leaf?.(x2, y2, len * 0.7);
}
