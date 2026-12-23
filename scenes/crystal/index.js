import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line, jag, halo } from "../../renderer/paint.js";

export default {
  id: "crystal",
  name: "معدن کریستال زیرزمینی",
  note: "کریستال‌های بنفش، فیروزه‌ای و صورتی که با هم نفس می‌کشند",
  // cave deep, cave rock, haze, violet, turquoise, pink, water deep, water bright
  palette: {
    day: ["#1a1838", "#4a4470", "#5a5a9c", "#a06cff", "#3fe0d8", "#ff7ac8", "#0f3a56", "#58e8e4"],
    night: ["#07060f", "#211d38", "#231f4a", "#7a3cf0", "#16b8b8", "#e8409c", "#05182a", "#1fb8c4"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 170, glsl: particles },
  art: {
    layers: 3,
    glow: true,
    paint({ layers: [far, mid, near], glow, w, R }) {
      const hues = [["#a274ff", "#5a2ec4", "#e3d2ff"], ["#46dcd6", "#0f7f94", "#d8fffb"], ["#ff83cc", "#b32d80", "#ffe0f3"]];
      // One crystal: a tapered prism with three faces, a pointed tip and a bright spine.
      const shard = (g, x, y, len, a, turn, hue, light) => {
        const [c, d, hi] = hues[hue], b = a * 0.32, tip = -len, s = -len * 0.78;
        for (const t of [g, glow]) {
          t.save();
          t.translate(x, y);
          t.rotate(turn);
          if (t === g) {
            poly(t, [[-a, 0], [-a * 0.9, s], [0, tip], [-b, s * 0.98], [-b, 0]], ramp(t, 0, 0, 0, tip, d, c));
            poly(t, [[-b, 0], [-b, s * 0.98], [0, tip], [b * 1.6, s * 1.02], [b * 1.6, 0]], ramp(t, 0, 0, 0, tip, c, hi));
            poly(t, [[b * 1.6, 0], [b * 1.6, s * 1.02], [0, tip], [a * 0.9, s], [a, 0]], ramp(t, 0, 0, 0, tip, mix(d, "#000020", 0.45), d));
            line(t, [[-b, 0], [-b, s * 0.98], [0, tip], [b * 1.6, s * 1.02]], hi + "cc", 1.6);
            for (let i = 0; i < 3; i++) {
              const q = s * R.in(0.15, 0.8);
              line(t, [[-a * 0.9, q], [a * R.in(-0.2, 0.9), q - a * R.in(0.4, 1.2)]], hi + "55", 1);
            }
          } else {
            poly(t, [[-a, 0], [-a * 0.9, s], [0, tip], [a * 0.9, s], [a, 0]], ramp(t, 0, 0, 0, tip, mix("#000000", c, 0.4 * light), mix("#000000", c, 0.8 * light)));
          }
          t.restore();
        }
      };
      const cluster = (g, x, y, size, up, hue, light = 1) => {
        halo(glow, x, y - up * size * 0.35, size * 1.5, mix("#000000", hues[hue][0], 0.32 * light));
        const list = Array.from({ length: Math.round(R.in(6, 10)) }, () => R.in(-1, 1)).sort((a, b) => Math.abs(b) - Math.abs(a));
        for (const s of list)
          shard(g, x + s * size * 0.34, y, size * (1.05 - Math.abs(s) * 0.6) * R.in(0.75, 1.1), size * R.in(0.075, 0.13), (up > 0 ? 0 : Math.PI) + s * 0.85 * up, R() < 0.78 ? hue : (hue + 1) % 3, light);
        // Rubble hides where the shards enter the rock.
        for (let i = 0; i < 14; i++) {
          const a = x + R.in(-0.5, 0.5) * size, r = size * R.in(0.05, 0.12), pts = [0, 1, 2, 3, 4, 5].map((k) => [a + Math.cos(k) * r * R.in(0.8, 1.4), y + up * r * 0.5 + Math.sin(k) * r * R.in(0.5, 0.9)]);
          poly(g, pts, R.pick(["#2a2548", "#3a345c", "#4c4676"]));
          poly(glow, pts, "#000000");
        }
      };
      const stalactite = (g, x, base, len, wid, a, b) => {
        const tip = [x + R.in(-3, 3), base + len];
        poly(g, [...jag(R, [x - wid, base], tip, 0.18, 4), ...jag(R, tip, [x + wid, base], 0.18, 4)], ramp(g, x - wid, 0, x + wid, 0, a, b, mix(b, "#000000", 0.5)));
      };
      const roof = (g, high, step, len, a, b) => {
        const mid = [w * 0.5, high * 0.45];
        poly(g, [[-20, -20], ...jag(R, [-20, high * 1.7], mid, 0.25, 6), ...jag(R, mid, [w + 20, high * 1.9], 0.25, 6), [w + 20, -20]], ramp(g, 0, 0, 0, high * 1.6, a, b));
        for (let x = 0; x < w; x += step * R.in(0.5, 1.4)) {
          const e = Math.abs(x / w - 0.5);
          stalactite(g, x, high * (0.45 + 1.3 * Math.pow(e * 2, 1.6)) - 20, len * R.in(0.35, 1.2) * (0.6 + e), step * R.in(0.1, 0.24), b, a);
        }
      };
      roof(far, 190, 70, 190, "#4a4470", "#6e68a0");
      for (const [x, s, h] of [[0.27, 70, 2], [0.36, 90, 0], [0.47, 60, 1], [0.58, 110, 2], [0.7, 80, 1]]) cluster(far, x * w, 655, s, 1, h, 0.5);
      grain(far, R, 0, 0, w, 700, 1500, ["#000010", "#a8a0e0"], 5);
      roof(mid, 120, 120, 260, "#2e2a4a", "#4a4470");
      for (const side of [0, 1]) {
        const pts = jag(R, [side ? w * 0.7 : w * 0.24, 1020], [side ? w + 20 : -20, side ? 520 : 600], 0.22, 6);
        poly(mid, [...pts, [side ? w + 20 : -20, 1020]], ramp(mid, 0, 540, 0, 1000, "#544c80", "#1a1730"));
      }
      grain(mid, R, 0, 0, w, 1000, 2600, ["#000010", "#8c80c8", "#1a1838"], 6);
      cluster(mid, w * 0.62, 95, 190, -1, 0);
      cluster(mid, w * 0.37, 80, 130, -1, 1, 0.8);
      cluster(mid, w * 0.8, 830, 330, 1, 0);
      cluster(mid, w * 0.91, 760, 260, 1, 1);
      cluster(mid, w * 0.13, 880, 220, 1, 1, 0.9);
      for (const pts of [[...jag(R, [-20, 850], [w * 0.36, 1015], 0.2, 6), [-20, 1020]], [...jag(R, [w * 0.66, 1015], [w + 20, 800], 0.2, 6), [w + 20, 1020]]])
        poly(near, pts, ramp(near, 0, 820, 0, 1000, "#38325a", "#0c0a1a"));
      grain(near, R, 0, 700, w, 300, 1200, ["#000010", "#8c80c8"], 6);
      cluster(near, w * 0.93, 990, 330, 1, 2);
      cluster(near, w * 0.75, 1015, 170, 1, 1);
      cluster(near, w * 0.06, 1000, 250, 1, 2, 0.9);
      cluster(near, w * 0.25, 1020, 130, 1, 0, 0.9);
    },
  },
};
