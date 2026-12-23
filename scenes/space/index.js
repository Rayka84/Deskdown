import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line, disc, halo, jag } from "../../renderer/paint.js";

export default {
  id: "space",
  name: "خرابه‌های فضایی",
  note: "دو ماه، سفینهٔ شکسته و گیاهان بیگانهٔ نورانی",
  // sky top, horizon, nebula a, nebula b, ground lit, ground dark, plant cyan, plant magenta
  palette: {
    day: ["#1c3a5c", "#e8a88c", "#5c78b0", "#c07898", "#a87468", "#402c44", "#50f0d0", "#ff70c0"],
    night: ["#04040e", "#2c1c50", "#1c3c78", "#6c2474", "#3c3458", "#0e0a1c", "#20f0c8", "#f040b0"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 190, glsl: particles },
  art: {
    layers: 3,
    glow: true,
    paint({ layers: [far, mid, near], glow, w, R }) {
      // Mesas and natural arches on the horizon.
      const mesa = (x, y, b, h) => {
        const pts = [[x - b, y], [x - b * 0.72, y - h * 0.5], [x - b * 0.62, y - h], ...jag(R, [x - b * 0.6, y - h], [x + b * 0.55, y - h * 0.96], 0.08, 4), [x + b * 0.7, y - h * 0.45], [x + b, y]];
        poly(far, pts, ramp(far, x - b, 0, x + b, 0, "#c08c80", "#74506c"));
        for (let i = 1; i < 6; i++) line(far, [[x - b * 0.66, y - h * i / 6.4], [x + b * 0.64, y - h * i / 6.4 + 3]], "#40284455", 3);
      };
      for (const [x, b, h] of [[0.06, 120, 130], [0.26, 80, 190], [0.36, 60, 90], [0.56, 90, 120], [0.98, 150, 210]]) mesa(x * w, 810, b * 1.15, h * 1.5);
      far.lineWidth = 34; far.strokeStyle = "#8c6074"; far.beginPath(); far.ellipse(w * 0.45, 815, 84, 210, 0, Math.PI, 0); far.stroke();

      // The wreck: a ribbed hull stuck in the ground, its ring drive torn open.
      const sx = w * 0.70, sy = 770;
      mid.save(); mid.translate(sx, sy); mid.rotate(-0.30); glow.save(); glow.translate(sx, sy); glow.rotate(-0.30);
      const hull = ramp(mid, 0, -110, 0, 100, "#c0c4d0", "#747c94", "#2c2c44");
      mid.strokeStyle = "#4c5068"; mid.lineWidth = 30; mid.beginPath(); mid.ellipse(-70, -10, 62, 214, 0, 0.5, 5.3); mid.stroke();
      mid.strokeStyle = "#9ca4b8"; mid.lineWidth = 9; mid.beginPath(); mid.ellipse(-76, -10, 62, 214, 0, 0.5, 5.3); mid.stroke();
      for (let i = 0; i < 15; i++) { const a = 0.6 + i * 0.32; for (const [g, c] of [[glow, "#20c8c0"], [mid, "#a0f0e8"]]) disc(g, -70 + Math.cos(a) * 62, -10 + Math.sin(a) * 214, 3.6, 5, i % 4 ? c : "#e05030"); }
      poly(mid, [[-250, -50], [-170, -84], [60, -92], [210, -74], [330, -30], [372, 6], [320, 40], [190, 70], [-40, 84], [-190, 74], [-250, 44]], hull);
      // Torn section shows ribs and a dying reactor.
      const tear = [[-30, -90], [70, -92], [96, -40], [60, -10], [84, 34], [40, 78], [-24, 82], [-46, 30], [-16, -10], [-50, -46]];
      poly(mid, tear, "#0c0a18"); poly(glow, tear, "#1c0c14");
      for (let i = 0; i < 6; i++) { mid.strokeStyle = "#5c6480"; mid.lineWidth = 7; mid.beginPath(); mid.ellipse(-30 + i * 23, -4, 14, 84, 0, -1.6, 1.6); mid.stroke(); }
      halo(glow, 20, 0, 130, "#c04818"); disc(glow, 20, 0, 17, 26, "#ffb060"); disc(mid, 20, 0, 17, 26, "#ffc890");
      for (let i = 0; i < 8; i++) line(mid, [[-240 + i * 26, -58], [-236 + i * 26, 60]], "#2c2c4466", 2);
      for (let i = 0; i < 9; i++) line(mid, [[110 + i * 24, -86 + i * 7], [108 + i * 24, 70 - i * 6]], "#2c2c4466", 2);
      line(mid, [[-240, -10], [-60, -14]], "#e06848", 9); line(mid, [[110, -16], [330, -4]], "#e06848", 9);
      for (let i = 0; i < 7; i++) { disc(mid, 140 + i * 25, -40 + i * 3.4, 6, 6, "#182038"); if (i % 3) disc(glow, 140 + i * 25, -40 + i * 3.4, 6, 6, i % 2 ? "#c08040" : "#387080"); }
      poly(mid, [[190, -76], [150, -190], [196, -196], [262, -56]], "#5c6480"); poly(mid, [[150, -190], [196, -196], [200, -184], [156, -176]], "#e06848");
      poly(mid, [[150, 74], [90, 178], [150, 176], [240, 58]], "#3c4058");
      mid.restore(); glow.restore();
      // Pieces of plating around it.
      for (let i = 0; i < 12; i++) { const x = w * R.in(0.42, 1), y = R.in(770, 840), s = R.in(8, 34); poly(mid, [[x - s, y], [x - s * 0.6, y - s * R.in(0.5, 1.4)], [x + s * 0.5, y - s * R.in(0.3, 1.1)], [x + s, y]], R.pick(["#6c7490", "#4c5068", "#8c94a8", "#804c44"])); }
      const soil = (g, a, b, c0, c1) => poly(g, [[-20, 1020], ...jag(R, [-20, a], [w + 20, b], 0.05, 7), [w + 20, 1020]], ramp(g, 0, Math.min(a, b) - 20, 0, 1000, c0, c1));
      soil(mid, 800, 812, "#a87468", "#40283c");
      grain(mid, R, 0, 640, w, 360, 3400, ["#281828", "#e0a890", "#5c3c50"], 6);
      for (let i = 0; i < 9; i++) { const x = R() * w, y = R.in(840, 960), s = R.in(20, 70); disc(mid, x, y, s, s * 0.22, "#38203499"); disc(mid, x, y + s * 0.07, s * 0.96, s * 0.18, "#8c5c60aa"); }

      // Alien garden: bulbs on curled stems, feathered fronds, glowing pores.
      const bulb = (x, y, h, c, lean) => {
        const tx = x + lean, ty = y - h;
        for (const [g, k] of [[near, 1], [glow, 0.4]]) { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - lean * 0.6, y - h * 0.5, tx + lean * 0.4, ty - h * 0.18, tx + lean * 0.35, ty + h * 0.12); g.strokeStyle = k === 1 ? mix(c, "#101830", 0.55) : mix("#000000", c, 0.35); g.lineWidth = h * 0.045 + 1.5; g.stroke(); }
        const bx = tx + lean * 0.35, by = ty + h * 0.16, r = h * 0.12 + 5;
        halo(glow, bx, by, r * 5.5, mix("#000000", c, 0.45));
        for (const [g, a, b] of [[near, mix(c, "#ffffff", 0.55), mix(c, "#101830", 0.35)], [glow, mix(c, "#ffffff", 0.3), mix("#000000", c, 0.7)]]) { g.beginPath(); g.moveTo(bx, by - r); g.bezierCurveTo(bx + r * 1.3, by - r * 0.4, bx + r * 0.9, by + r * 1.3, bx, by + r * 1.7); g.bezierCurveTo(bx - r * 0.9, by + r * 1.3, bx - r * 1.3, by - r * 0.4, bx, by - r); g.fillStyle = ramp(g, 0, by - r, 0, by + r * 1.7, b, a); g.fill(); }
      };
      const frond = (x, y, h, c, a) => {
        let px = x, py = y, ang = -Math.PI / 2 + a;
        for (let i = 0; i < 18; i++) {
          const l = h / 18, qx = px + Math.cos(ang) * l, qy = py + Math.sin(ang) * l, s = h * 0.26 * Math.sin(((i + 1) / 19) * Math.PI);
          line(near, [[px, py], [qx, qy]], mix(c, "#101830", 0.5), 3.4 - i * 0.14);
          for (const k of [-1, 1]) { const e = [qx + Math.cos(ang + k * 1.0) * s, qy + Math.sin(ang + k * 1.0) * s]; line(near, [[qx, qy], e], mix(c, "#182040", 0.42), 2.6); line(glow, [[qx, qy], e], mix("#000000", c, 0.34), 2); disc(near, ...e, 2.6, 2.6, mix(c, "#ffffff", 0.4)); disc(glow, ...e, 2.8, 2.8, c); }
          px = qx; py = qy; ang += a * 0.11;
        }
      };
      poly(near, [[-20, 1020], ...jag(R, [-20, 900], [w * 0.36, 1012], 0.12, 5)], ramp(near, 0, 890, 0, 1000, "#5c4058", "#140c1c"));
      poly(near, [...jag(R, [w * 0.6, 1012], [w + 20, 890], 0.12, 5), [w + 20, 1020]], ramp(near, 0, 890, 0, 1000, "#5c4058", "#140c1c"));
      const cy = "#30f0cc", mg = "#ff58b8", am = "#ffc060", vi = "#8c70ff";
      frond(w * 0.03, 940, 210, cy, 0.22); frond(w * 0.11, 965, 150, vi, 0.3); frond(w * 0.975, 940, 250, mg, -0.24); frond(w * 0.90, 960, 190, cy, -0.32); frond(w * 0.82, 985, 120, vi, 0.26);
      for (const [x, y, h, c, l] of [[0.07, 960, 150, mg, 26], [0.15, 985, 96, am, -18], [0.2, 995, 70, cy, 14], [0.87, 975, 140, am, -26], [0.94, 975, 170, cy, -34], [0.78, 1000, 84, mg, 16], [0.72, 1008, 60, cy, -12]]) bulb(x * w, y, h, c, l);
      for (let i = 0; i < 70; i++) { const l = R() < 0.45, x = l ? R.in(0, 0.3) * w : R.in(0.66, 1) * w, y = R.in(945, 1000), c = R.pick([cy, mg, vi]); disc(near, x, y, 3.4, 2, c); disc(glow, x, y, 3.4, 2, c); }
    },
  },
};
