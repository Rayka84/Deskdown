import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line, disc, tree, halo, jag } from "../../renderer/paint.js";

export default {
  id: "village",
  name: "دهکده جادوگران در مه",
  note: "کلبه‌های کج، دیگ بخارکنان، کلاغ‌ها و مه بنفش",
  // sky top, horizon, fog, fog light, ground, brew green, window warm, far trees
  palette: {
    day: ["#6c6c9c", "#e0b8c0", "#a890b8", "#dcc8dc", "#4c4458", "#6cd870", "#ffc068", "#7c7098"],
    night: ["#0c0a24", "#4c2c6c", "#4c3078", "#8c68b8", "#120e20", "#50f068", "#ffa040", "#281c4c"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 130, glsl: particles },
  art: {
    layers: 3,
    glow: true,
    sprites: true,
    paint({ layers: [far, mid, near], glow, sprites, w, R, spot }) {
      const bark = (d) => mix("#2c2034", "#140e1c", d / 7);
      for (let i = 0; i < 13; i++) tree(far, R, w * (0.02 + i * 0.08) + R.in(-20, 20), 760, R.in(60, 105), -Math.PI / 2 + R.in(-0.2, 0.2), R.in(9, 16), 5, () => "#50406c", null, 0.6);
      poly(far, [[-20, 1000], ...jag(R, [-20, 730], [w + 20, 720], 0.07, 6), [w + 20, 1000]], "#50406c");

      // A hut that leans, with a hat of a roof.
      const hut = (x, y, s, lean, hue) => {
        const P = (px, py) => [x + px * s + lean * s * (-py / 150) * Math.abs(py) / 90, y + py * s];
        const wall = [P(-62, 6), P(-54, -96), P(58, -96), P(64, 6)];
        poly(mid, wall, ramp(mid, x - 60 * s, 0, x + 60 * s, 0, "#4c3c4c", "#8c7068", "#54404c"));
        for (let i = 0; i < 26; i++) { const a = P(R.in(-52, 50), R.in(-90, 0)); disc(mid, ...a, R.in(4, 9) * s, R.in(2, 5) * s, R.pick(["#6c5658", "#a08478", "#3c3040"])); }
        for (const q of [-58, 0, 58]) line(mid, [P(q, 4), P(q * 0.95, -96)], "#2c1c24", 7 * s);
        line(mid, [P(-56, -50), P(60, -50)], "#2c1c24", 6 * s); line(mid, [P(-58, 0), P(0, -92)], "#2c1c24", 5 * s);
        // Roof: swooping, crooked tip.
        const tip = P(lean > 0 ? 34 : -34, -250);
        const L = P(-88, -80), M = P(0, -90), S = P(90, -78);
        mid.beginPath(); mid.moveTo(...L); mid.quadraticCurveTo(...P(-30, -130), ...P(-14, -190)); mid.quadraticCurveTo(...P(-4, -230), ...tip); mid.quadraticCurveTo(...P(20, -200), ...P(30, -170)); mid.quadraticCurveTo(...P(44, -120), ...S); mid.quadraticCurveTo(...M, ...L);
        mid.fillStyle = ramp(mid, L[0], 0, S[0], 0, mix(hue, "#100818", 0.45), hue, mix(hue, "#100818", 0.6)); mid.fill();
        mid.save(); mid.clip();
        for (let r = 0; r < 17; r++) for (let q = -9; q < 9; q++) { const a = P(q * 11 + (r % 2) * 5, -84 - r * 10); mid.beginPath(); mid.arc(a[0], a[1], 6.6 * s, 0, Math.PI); mid.strokeStyle = "#0c081466"; mid.lineWidth = 1.7 * s; mid.stroke(); }
        mid.restore();
        // Chimney with smoke source.
        const c = P(46, -150); poly(mid, [P(34, -128), P(36, -176), P(56, -178), P(56, -110)], "#5c4850"); poly(mid, [P(32, -174), P(32, -184), P(60, -186), P(60, -176)], "#7c6468");
        spot(c[0], c[1] - 32 * s, s, 1);
        const pane = (a, b, ww, hh, round_) => {
          for (const [g, k] of [[mid, "#ffd080"], [glow, "#e88828"]]) { g.beginPath(); const [px, py] = P(a, b); g.roundRect(px, py, ww * s, hh * s, round_ ? [ww * s / 2, ww * s / 2, 0, 0] : 3); g.fillStyle = k; g.fill(); g.strokeStyle = g === mid ? "#2c1c24" : "#000"; g.lineWidth = 3 * s; g.stroke(); line(g, [[px + ww * s / 2, py], [px + ww * s / 2, py + hh * s]], g.strokeStyle, 2.4 * s); line(g, [[px, py + hh * s * 0.5], [px + ww * s, py + hh * s * 0.5]], g.strokeStyle, 2.4 * s); }
          const [hx, hy] = P(a + ww / 2, b + hh / 2); halo(glow, hx, hy, 105 * s, "#50280c");
        };
        pane(18, -42, 26, 30); pane(-42, -86, 20, 26, true); pane(-12, -152, 18, 24, true);
        poly(mid, [P(-40, 4), P(-38, -44), P(-28, -54), P(-14, -44), P(-12, 4)], "#3c2028"); disc(mid, ...P(-17, -20), 2.4 * s, 2.4 * s, "#e0b060");
      };
      hut(w * 0.40, 742, 0.62, -0.3, "#54386c"); hut(w * 0.985, 735, 0.85, -0.4, "#5c3c58"); hut(w * 0.545, 760, 0.92, 0.42, "#6c3c5c"); hut(w * 0.80, 775, 1.28, -0.4, "#483a74");
      const g0 = jag(R, [-20, 780], [w * 0.5, 765], 0.05, 6).concat(jag(R, [w * 0.5, 765], [w + 20, 780], 0.05, 6));
      poly(mid, [[-20, 1020], ...g0, [w + 20, 1020]], ramp(mid, 0, 760, 0, 1000, "#5c5068", "#241c30"));
      grain(mid, R, 0, 480, w, 520, 3000, ["#181020", "#8c7c94", "#3c3048"], 6);
      // Winding path.
      mid.beginPath(); mid.moveTo(w * 0.52, 775); mid.bezierCurveTo(w * 0.60, 820, w * 0.40, 860, w * 0.52, 1010); mid.lineTo(w * 0.70, 1010); mid.bezierCurveTo(w * 0.52, 880, w * 0.66, 820, w * 0.545, 775); mid.fillStyle = "#8c7c8888"; mid.fill();
      for (let i = 0; i < 40; i++) { const t = R(), x = w * (0.53 + 0.05 * Math.sin(t * 6) + 0.05 * t) + R.in(-20, 20) * (0.4 + t * 2), y = 785 + t * 210; disc(mid, x, y, R.in(5, 12) * (0.4 + t), R.in(2, 5) * (0.4 + t), "#a8989c88"); }

      // Cauldron on its fire.
      const cx = w * 0.655, cy = 905;
      for (const [a, b] of [[-54, 28], [54, 28], [-20, 34], [26, 34]]) line(near, [[cx + a, cy + b], [cx - a * 0.4, cy + 6]], "#4c2c20", 11);
      halo(glow, cx, cy + 14, 170, "#6c3008");
      disc(near, cx, cy - 34, 62, 52, ramp(near, cx - 60, 0, cx + 60, 0, "#1c1824", "#5c5468", "#14101c")); disc(near, cx, cy - 74, 58, 13, "#3c3648"); disc(near, cx, cy - 75, 50, 9, "#6cf070"); disc(glow, cx, cy - 75, 50, 9, "#58e060"); halo(glow, cx, cy - 90, 150, "#1c5c24");
      for (let i = 0; i < 7; i++) { const a = cx + R.in(-40, 40); poly(near, [[a - 8, cy + 26], [a + R.in(-5, 5), cy - R.in(0, 14)], [a + 8, cy + 26]], "#ff9840"); poly(glow, [[a - 8, cy + 26], [a + R.in(-5, 5), cy - R.in(0, 14)], [a + 8, cy + 26]], "#ff8020"); }
      spot(cx, cy - 78, 0, 2);

      // Foreground: gnarled tree, fence, pumpkins, mushrooms.
      const soil = [[-20, 1020], ...jag(R, [-20, 935], [w * 0.36, 1010], 0.08, 5), [w * 0.36, 1020]], soil2 = [[w * 0.62, 1020], ...jag(R, [w * 0.62, 1012], [w + 20, 920], 0.08, 5), [w + 20, 1020]];
      tree(near, R, w * 0.955, 960, 205, -Math.PI / 2 - 0.18, 52, 7, bark, null, 0.62);
      disc(near, w * 0.952, 850, 13, 19, "#0a0610"); 
      poly(near, soil, "#1c1628"); poly(near, soil2, "#1c1628");
      for (let i = 0; i < 9; i++) { const x = w * 0.70 + i * 34, y = 985 - i * 5, h = R.in(62, 92), l = R.in(-7, 7); poly(near, [[x - 6, y], [x - 6 + l, y - h], [x + l, y - h - 11], [x + 6 + l, y - h], [x + 6, y]], "#2c2234"); }
      line(near, [[w * 0.695, 950], [w * 0.70 + 280, 905]], "#2c2234", 7); line(near, [[w * 0.695, 922], [w * 0.70 + 280, 885]], "#2c2234", 6);
      const pumpkin = (x, y, s) => {
        for (const q of [-0.62, 0.62, -0.32, 0.32, 0]) disc(near, x + q * s, y - s * 0.62, s * 0.5, s * 0.62, ramp(near, 0, y - s * 1.2, 0, y, "#e88838", "#7c3418"));
        line(near, [[x, y - s * 1.15], [x + s * 0.12, y - s * 1.5]], "#5c7040", s * 0.16);
        for (const [g, c] of [[near, "#ffe080"], [glow, "#ffb040"]]) { poly(g, [[x - s * 0.5, y - s * 0.72], [x - s * 0.32, y - s * 1.0], [x - s * 0.14, y - s * 0.72]], c); poly(g, [[x + s * 0.5, y - s * 0.72], [x + s * 0.32, y - s * 1.0], [x + s * 0.14, y - s * 0.72]], c); poly(g, [[x - s * 0.6, y - s * 0.5], [x - s * 0.3, y - s * 0.38], [x - s * 0.1, y - s * 0.5], [x + s * 0.12, y - s * 0.38], [x + s * 0.34, y - s * 0.5], [x + s * 0.6, y - s * 0.52], [x + s * 0.3, y - s * 0.16], [x - s * 0.3, y - s * 0.16]], c); }
        halo(glow, x, y - s * 0.6, s * 3, "#4c2408");
      };
      pumpkin(w * 0.765, 996, 34); pumpkin(w * 0.80, 1003, 24); pumpkin(w * 0.10, 985, 30);
      for (let i = 0; i < 16; i++) { const l = i % 2, x = (l ? R.in(0.0, 0.26) : R.in(0.82, 0.99)) * w, y = R.in(965, 1000), s = R.in(7, 16), c = R.pick(["#8cf0c0", "#c08cff", "#ff9cc8"]); line(near, [[x, y], [x, y - s * 1.3]], "#c8b8c8", s * 0.3); for (const [g, k] of [[near, c], [glow, mix("#000000", c, 0.55)]]) { g.beginPath(); g.ellipse(x, y - s * 1.2, s, s * 0.75, 0, Math.PI, 0); g.fillStyle = k; g.fill(); } halo(glow, x, y - s, s * 4, mix("#000000", c, 0.22)); }

      // Crows: wings up, wings down, perched.
      const crow = (x, wing) => {
        const g = sprites; g.save(); g.translate(x, 128); g.fillStyle = "#0c0814";
        disc(g, 0, 0, 44, 15, "#0c0814", -0.12); disc(g, 42, -10, 14, 12, "#0c0814"); poly(g, [[52, -14], [76, -6], [52, -3]], "#2c2434"); poly(g, [[-36, 0], [-88, 6], [-80, 20], [-34, 12]], "#0c0814");
        for (const [k, s] of [[1, 1], [0.6, 0.8]]) poly(g, [[14 * s, -4], [-4, wing * 40], [-30 * k - 10, wing * 92 * s], [-34, wing * 74], [-48, wing * 72], [-44, wing * 52], [-58, wing * 46], [-30, 0]], "#0c0814");
        g.restore();
      };
      crow(128, -1); crow(384, 0.8);
      const g = near; for (const [x, y, k] of [[w * 0.727, 885, 1], [w * 0.70 + 208, 852, -1]]) { disc(g, x, y, 15, 9, "#0c0814", -0.5 * k); disc(g, x + 11 * k, y - 11, 7, 6.4, "#0c0814"); poly(g, [[x + 16 * k, y - 13], [x + 27 * k, y - 9], [x + 16 * k, y - 8]], "#3c3444"); poly(g, [[x - 8 * k, y], [x - 30 * k, y + 14], [x - 20 * k, y + 17], [x, y + 6]], "#0c0814"); disc(g, x + 13 * k, y - 12, 1.4, 1.4, "#ffb050"); }
    },
  },
};
