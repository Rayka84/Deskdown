import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line, jag, disc, halo } from "../../renderer/paint.js";

export default {
  id: "ocean",
  name: "اعماق اقیانوس",
  note: "شهر گمشده، مرجان‌های نورانی و سایهٔ نهنگ",
  // surface, mid water, abyss, light rays, reef rock, coral pink, coral amber, bioluminescence
  palette: {
    day: ["#4cc4d8", "#14789c", "#06304e", "#c8fff4", "#2c4a5c", "#ff6a9a", "#ffb060", "#5cf0e0"],
    night: ["#0c3a5c", "#072444", "#020a1c", "#5a9cd8", "#142434", "#ff4a90", "#ff9a48", "#38e8e0"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 210, glsl: particles },
  art: {
    layers: 3,
    glow: true,
    sprites: true,
    paint({ layers: [far, mid, near], glow, sprites, w, R }) {
      const stone = (g, x, wid, a, b) => ramp(g, x - wid, 0, x + wid, 0, mix(b, "#000820", 0.3), a, b);
      const column = (g, x, y, h, r, broken) => {
        const top = y - h;
        g.fillStyle = stone(g, x, r, "#a8c8c4", "#5a8088");
        if (broken) poly(g, [[x - r * 1.1, y], [x - r * 0.9, top + r * 0.6], [x - r * 0.3, top - r * 0.3], [x + r * 0.2, top + r * 0.9], [x + r * 0.9, top], [x + r * 1.1, y]], g.fillStyle);
        else {
          poly(g, [[x - r * 1.1, y], [x - r * 0.88, top], [x + r * 0.88, top], [x + r * 1.1, y]], g.fillStyle);
          for (const [d, e] of [[1.25, 0], [1.5, 0.32]]) { g.fillStyle = stone(g, x, r, "#c0dcd4", "#6a949a"); g.fillRect(x - r * d, top - r * (0.35 + e), r * d * 2, r * 0.34); }
        }
        for (let i = -2; i <= 2; i++) line(g, [[x + i * r * 0.36, y], [x + i * r * 0.3, top + r]], "#0c304066", r * 0.1);
        g.fillStyle = stone(g, x, r, "#8cb0b0", "#4a7078");
        g.fillRect(x - r * 1.4, y - r * 0.5, r * 2.8, r * 0.6);
      };
      const temple = (g, x, y, wid, h, n) => {
        const step = wid / (n - 1), r = step * 0.17;
        poly(g, [[x - wid * 0.6, y + h * 0.16], [x - wid * 0.55, y], [x + wid * 0.55, y], [x + wid * 0.6, y + h * 0.16]], ramp(g, 0, y, 0, y + h * 0.16, "#7ca4a8", "#34586a"));
        for (let i = 0; i < n; i++) column(g, x - wid / 2 + i * step, y, h * (i === n - 1 ? 0.55 : 1), r, i === n - 1);
        const t = y - h - r * 0.7;
        poly(g, [[x - wid * 0.56, t], [x - wid * 0.56, t - h * 0.1], [x + wid * 0.3, t - h * 0.1], [x + wid * 0.34, t - h * 0.03], [x + wid * 0.42, t]], "#8cb4b4");
        poly(g, [[x - wid * 0.58, t - h * 0.1], [x - wid * 0.04, t - h * 0.36], [x + wid * 0.12, t - h * 0.29], [x + wid * 0.17, t - h * 0.2], [x + wid * 0.28, t - h * 0.1]], ramp(g, 0, t - h * 0.36, 0, t, "#a8ccc8", "#5c888e"));
      };
      const dome = (g, x, y, r) => {
        poly(g, [[x - r, y], [x - r, y - r * 0.9], [x + r, y - r * 0.9], [x + r, y]], stone(g, x, r, "#9cc0c0", "#4c727c"));
        g.beginPath(); g.arc(x, y - r * 0.9, r * 1.04, Math.PI, Math.PI * 1.82); g.lineTo(x + r * 0.5, y - r * 1.05); g.lineTo(x + r * 1.04, y - r * 0.9); g.closePath();
        g.fillStyle = stone(g, x, r, "#8cc8c0", "#3c7480"); g.fill();
        for (let i = -1; i <= 1; i++) {
          for (const [t, c] of [[g, "#103448"], [glow, "#0c5a60"]]) { t.beginPath(); t.arc(x + i * r * 0.6, y - r * 0.45, r * 0.17, Math.PI, 0); t.lineTo(x + i * r * 0.6 + r * 0.17, y); t.lineTo(x + i * r * 0.6 - r * 0.17, y); t.fillStyle = c; t.fill(); }
        }
      };
      const bed = (g, pts, a, b) => poly(g, [[-20, 1020], ...pts, [w + 20, 1020]], ramp(g, 0, 600, 0, 1000, a, b));
      // Skyline of the drowned city, far away.
      for (let i = 0; i < 17; i++) {
        const x = w * (0.2 + 0.8 * (i / 17)) + R.in(-15, 15), h = R.in(70, 260) * (1 - Math.abs(i / 17 - 0.55) * 0.9), b = R.in(12, 30);
        if (R() < 0.3) { dome(far, x, 700, b * 1.6); continue; }
        poly(far, [[x - b, 720], [x - b * 0.8, 700 - h], [x, 700 - h - b * R.in(0.4, 2.6)], [x + b * 0.8, 700 - h], [x + b, 720]], "#7ca4b0");
        for (let j = 0; j < h / 30; j++) if (R() < 0.6) { far.fillStyle = "#24506a"; far.fillRect(x - b * 0.4 + R() * b * 0.5, 690 - j * 26, 5, 11); }
      }
      bed(far, jag(R, [-20, 720], [w + 20, 690], 0.08, 7), "#5c8494", "#2c5468");
      bed(mid, jag(R, [-20, 850], [w * 0.4, 800], 0.12, 6).concat(jag(R, [w * 0.4, 800], [w + 20, 760], 0.1, 6)), "#4a7480", "#1c3c4c");
      temple(mid, w * 0.72, 775, 330, 250, 6);
      dome(mid, w * 0.945, 780, 78);
      column(mid, w * 0.46, 815, 170, 17, true);
      column(mid, w * 0.52, 815, 235, 17, false);
      column(mid, w * 0.38, 822, 90, 15, true);
      // Remains of an aqueduct.
      const arch = (x, y, r, h) => {
        mid.fillStyle = stone(mid, x, r * 1.6, "#a0c4c0", "#54808a");
        mid.beginPath(); mid.moveTo(x - r * 1.5, y); mid.lineTo(x - r * 1.45, y - h - r * 1.5); mid.lineTo(x + r * 0.5, y - h - r * 1.55); mid.lineTo(x + r * 0.7, y - h - r * 1.1);
        mid.lineTo(x + r * 1.1, y - h - r * 1.2); mid.lineTo(x + r * 1.5, y - h - r * 0.5); mid.lineTo(x + r * 1.5, y); mid.lineTo(x + r, y); mid.lineTo(x + r, y - h);
        mid.arc(x, y - h, r, 0, Math.PI, true); mid.lineTo(x - r, y); mid.closePath(); mid.fill();
        for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; line(mid, [[x + Math.cos(a) * r, y - h + Math.sin(a) * r], [x + Math.cos(a) * r * 1.3, y - h + Math.sin(a) * r * 1.3]], "#1c485866", 2.5); }
      };
      arch(w * 0.29, 850, 44, 62); arch(w * 0.225, 856, 34, 34);
      grain(mid, R, 0, 400, w, 600, 3600, ["#0c2838", "#b0dcd0", "#3c8078", "#0c2838"], 5);

      // Reef in front, with corals that make their own light.
      const L = jag(R, [-20, 860], [w * 0.34, 1010], 0.2, 6), S = jag(R, [w * 0.62, 1012], [w + 20, 850], 0.2, 6);
      poly(near, [...L, [-20, 1020]], ramp(near, 0, 850, 0, 1000, "#2c4858", "#0a1824"));
      poly(near, [...S, [w + 20, 1020]], ramp(near, 0, 850, 0, 1000, "#2c4858", "#0a1824"));
      grain(near, R, 0, 800, w, 200, 1600, ["#0a1824", "#5c8c94", "#7c5c80"], 6);
      const both = (fn) => { fn(near, 1); fn(glow, 0.8); };
      const fan = (x, y, s, c) => {
        const go = (px, py, l, a, d) => {
          const qx = px + Math.cos(a) * l, qy = py + Math.sin(a) * l;
          both((g, k) => line(g, [[px, py], [qx, qy]], k === 1 ? c : mix("#000000", c, 0.62), d * 1.5 + 1));
          if (d > 0) for (const e of [-0.42, 0.05, 0.46]) if (R() < 0.86) go(qx, qy, l * R.in(0.66, 0.84), a + e + R.in(-0.12, 0.12), d - 1);
          else both((g) => disc(g, qx, qy, 2.2, 2.2, mix(c, "#ffffff", 0.5)));
        };
        halo(glow, x, y - s, s * 2.4, mix("#000000", c, 0.35));
        go(x, y, s * 0.55, -Math.PI / 2 + R.in(-0.2, 0.2), 4);
      };
      const tubes = (x, y, s, c) => {
        halo(glow, x, y - s * 0.6, s * 1.9, mix("#000000", c, 0.35));
        for (let i = 0; i < 9; i++) {
          const a = x + R.in(-0.6, 0.6) * s, h = s * R.in(0.4, 1.2), r = s * R.in(0.07, 0.13), t = a + (a - x) * 0.4;
          poly(near, [[a - r * 0.7, y], [t - r, y - h], [t + r, y - h], [a + r * 0.7, y]], ramp(near, a - r, 0, a + r, 0, mix(c, "#100830", 0.5), c, mix(c, "#100830", 0.35)));
          disc(near, t, y - h, r, r * 0.42, mix(c, "#200820", 0.7));
          both((g) => { g.beginPath(); g.ellipse(t, y - h, r, r * 0.42, 0, 0, 7); g.strokeStyle = mix(c, "#ffffff", 0.45); g.lineWidth = 2.4; g.stroke(); });
        }
      };
      const brain = (x, y, s, c) => {
        halo(glow, x, y, s * 1.8, mix("#000000", c, 0.3));
        disc(near, x, y, s, s * 0.72, ramp(near, 0, y - s, 0, y + s, c, mix(c, "#081028", 0.75)));
        for (let i = 0; i < 26; i++) { const a = R.in(3.3, 6.1), q = R.in(0.1, 0.9); both((g) => disc(g, x + Math.cos(a) * s * q, y + Math.sin(a) * s * 0.7 * q, 3, 2, mix(c, "#ffffff", 0.35))); }
      };
      const pink = "#ff6a9a", amber = "#ffb060", teal = "#4cf0dc", violet = "#b080ff";
      fan(w * 0.05, 890, 74, pink); fan(w * 0.955, 885, 96, pink); fan(w * 0.80, 960, 62, violet); fan(w * 0.2, 965, 50, teal);
      tubes(w * 0.12, 930, 84, violet); tubes(w * 0.885, 925, 100, amber); tubes(w * 0.70, 1000, 60, teal); tubes(w * 0.27, 1010, 54, amber);
      brain(w * 0.01, 950, 54, teal); brain(w * 0.985, 960, 62, teal); brain(w * 0.165, 995, 40, pink); brain(w * 0.77, 1006, 36, pink);

      // Sprites: the whale (head to the right) and a small fish.
      const g = sprites;
      g.save(); g.translate(256, 128);
      g.beginPath(); g.moveTo(226, 2); g.bezierCurveTo(206, -52, 96, -62, 10, -44); g.bezierCurveTo(-70, -28, -140, -14, -190, -10);
      g.bezierCurveTo(-206, -34, -232, -44, -250, -42); g.bezierCurveTo(-238, -22, -226, -10, -216, -2); g.bezierCurveTo(-228, 8, -238, 24, -246, 40); g.bezierCurveTo(-224, 38, -204, 22, -190, 6);
      g.bezierCurveTo(-120, 14, -60, 32, 10, 44); g.bezierCurveTo(100, 60, 210, 44, 226, 2);
      g.fillStyle = ramp(g, 0, -50, 0, 50, "#5c8ca4", "#2c5470", "#90b8c0"); g.fill();
      for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(222 - i * 4, 10 + i * 5); g.quadraticCurveTo(120, 34 + i * 3, 30, 26 + i * 3); g.strokeStyle = "#1c405866"; g.lineWidth = 1.6; g.stroke(); }
      poly(g, [[70, 34], [10, 96], [-14, 100], [18, 40]], "#3c6880"); poly(g, [[-60, -32], [-96, -56], [-104, -48], [-92, -24]], "#3c6880");
      disc(g, 168, 4, 4, 4, "#0c2030"); g.restore();
      g.save(); g.translate(640, 128); disc(g, 0, 0, 74, 26, "#c8e8e0"); poly(g, [[-60, 0], [-112, -32], [-98, 0], [-112, 32]], "#c8e8e0"); disc(g, 48, -5, 5, 5, "#0c2030"); g.restore();
    },
  },
};
