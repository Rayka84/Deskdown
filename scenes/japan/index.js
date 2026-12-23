import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line, disc, tree, mountain, halo, jag } from "../../renderer/paint.js";

export default {
  id: "japan",
  name: "باغ ژاپنی فانتزی",
  note: "گیلاس، پل قرمز، فانوس سنگی و حوض کوی",
  // sky top, horizon, blossom, blossom deep, water deep, water light, foliage, lantern
  palette: {
    day: ["#8cc0dc", "#ffe6dc", "#ffc0d4", "#e07898", "#1c5c5c", "#8cccc0", "#5c8c50", "#ffcf80"],
    night: ["#0c1230", "#483c6c", "#c890c0", "#7c4884", "#06182a", "#2c5878", "#1c3440", "#ffb458"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 150, glsl: particles },
  art: {
    layers: 3,
    glow: true,
    paint({ layers: [far, mid, near], glow, w, R }) {
      const POND = 640;
      mountain(far, R, w * 0.47, 600, 760, 300, { lit: "#a0b4d0", dark: "#8098c0", cap: ["#ffffff", "#d0dcf0"], capAt: 0.36, rough: 0.12 });
      const hill = (g, y, amp, c0, c1, n) => {
        const pts = []; const a = R() * 9, b = R() * 9;
        for (let i = 0; i <= 60; i++) { const x = (i / 60) * (w + 40) - 20; pts.push([x, y - amp * (0.5 + 0.5 * Math.sin(x * 0.006 + a)) - amp * 0.4 * Math.sin(x * 0.015 + b)]); }
        poly(g, [...pts, [w + 20, 1000], [-20, 1000]], ramp(g, 0, y - amp, 0, y + 60, c0, c1));
        // Tree crowns along the line.
        for (let i = 0; i < n; i++) { const p = pts[Math.floor(R() * 60)], s = R.in(7, 20); disc(g, p[0] + R.in(-8, 8), p[1] - s * 0.3, s, s * R.in(0.7, 1), mix(c0, R.pick(["#e8a0b8", "#5c8c60", "#7ca470"]), R.in(0.2, 0.6))); }
      };
      hill(far, 610, 70, "#94b0a8", "#b4ccc0", 40);
      far.globalCompositeOperation = "destination-out"; far.fillStyle = "#000"; far.fillRect(0, POND, w, 400); far.globalCompositeOperation = "source-over";
      hill(mid, 648, 46, "#5c8460", "#446c50", 80);

      // Five-storey pagoda.
      const px = w * 0.83, base = 628;
      for (let i = 0; i < 5; i++) {
        const y = base - i * 52, b = 62 - i * 8;
        mid.fillStyle = ramp(mid, px - b, 0, px + b, 0, "#a83c30", "#d85c44", "#8c3028"); mid.fillRect(px - b * 0.62, y - 40, b * 1.24, 42);
        for (let k = -2; k <= 2; k++) { mid.fillStyle = "#4c1c1c"; mid.fillRect(px + k * b * 0.24 - 2, y - 38, 4, 38); }
        for (const k of [-1, 0, 1]) { mid.fillStyle = "#ffe0a0"; mid.fillRect(px + k * b * 0.36 - 5, y - 32, 10, 17); glow.fillStyle = "#e09038"; glow.fillRect(px + k * b * 0.36 - 5, y - 32, 10, 17); }
        poly(mid, [[px - b * 1.3, y - 41], [px - b * 1.05, y - 44], [px - b * 0.5, y - 62], [px + b * 0.5, y - 62], [px + b * 1.05, y - 44], [px + b * 1.3, y - 41], [px + b * 1.2, y - 36], [px - b * 1.2, y - 36]], ramp(mid, 0, y - 62, 0, y - 36, "#4c5c70", "#28344c"));
        line(mid, [[px - b * 1.3, y - 42], [px, y - 37], [px + b * 1.3, y - 42]], "#e8b060", 2);
      }
      line(mid, [[px, base - 262], [px, base - 330]], "#c89040", 5); for (let i = 0; i < 5; i++) line(mid, [[px - 9 + i, base - 282 - i * 9], [px + 9 - i, base - 282 - i * 9]], "#c89040", 3);
      halo(glow, px, base - 110, 190, "#301c08");
      // Red bridge.
      const bx = w * 0.60, bw = 330, by = 662, rise = 78;
      const arc = (t, lift = 0) => [bx - bw / 2 + t * bw, by - Math.sin(t * Math.PI) * rise - lift];
      const path = (lift, a = 0, b = 1) => Array.from({ length: 31 }, (_, i) => arc(a + ((b - a) * i) / 30, lift));
      poly(mid, [...path(0), ...path(-17).reverse()], ramp(mid, 0, by - rise, 0, by, "#c83828", "#7c1c18"));
      line(mid, path(2), "#ff7c58", 4);
      for (let i = 0; i <= 12; i++) { const [x, y] = arc(i / 12); line(mid, [[x, y], [x, y - 40]], "#c03424", 6); if (i % 3 === 0) { line(mid, [[x, y], [x, y - 50]], "#a82c20", 9); disc(mid, x, y - 54, 5, 6, "#e8b060"); } }
      line(mid, path(38), "#e04c34", 7); line(mid, path(40.5), "#ff8c68", 2); line(mid, path(20), "#c83c28", 4);
      for (const t of [0.24, 0.76]) { const [x, y] = arc(t); line(mid, [[x, y + 8], [x, 700]], "#8c241c", 10); }
      far.fillStyle = "#000";

      // Bank on the right with lantern and pines; cherry tree leaning in from the upper right.
      const lantern = (g, x, y, s) => {
        const c = ramp(g, x - 26 * s, 0, x + 26 * s, 0, "#8c8c90", "#c4c4bc", "#5c5c68");
        const P = (pts) => poly(g, pts.map(([a, b]) => [x + a * s, y - b * s]), c);
        P([[-24, 0], [-20, 10], [20, 10], [24, 0]]); P([[-9, 10], [-7, 56], [7, 56], [9, 10]]); P([[-20, 56], [-24, 64], [24, 64], [20, 56]]); P([[-15, 64], [-15, 88], [15, 88], [15, 64]]);
        P([[-34, 86], [-28, 94], [-10, 106], [10, 106], [28, 94], [34, 86]]); P([[-5, 106], [-8, 114], [0, 124], [8, 114], [5, 106]]);
        for (const [t, k] of [[g, "#ffd890"], [glow, "#ffb050"]]) { t.beginPath(); t.roundRect(x - 8 * s, y - 84 * s, 16 * s, 16 * s, 3 * s); t.fillStyle = k; t.fill(); }
        halo(glow, x, y - 76 * s, 150 * s, "#5c3410");
        disc(g, x - 14 * s, y - 100 * s, 12 * s, 4 * s, "#6c8c50"); disc(g, x + 10 * s, y - 60 * s, 10 * s, 3 * s, "#6c8c50");
      };
      const bank = (pts) => poly(near, pts, ramp(near, 0, 820, 0, 1000, "#7ca05c", "#1c3428"));
      bank([...jag(R, [w * 0.68, 1015], [w * 0.84, 900], 0.12, 5), ...jag(R, [w * 0.84, 900], [w + 20, 850], 0.1, 5), [w + 20, 1020]]);
      bank([[-20, 1020], ...jag(R, [-20, 930], [w * 0.26, 1015], 0.1, 5)]);
      const tuft = (x, y, s) => { for (let i = 0; i < 9; i++) line(near, [[x, y], [x + R.in(-0.7, 0.7) * s, y - R.in(0.5, 1) * s]], R.pick(["#7ca458", "#4c7444", "#a0bc6c"]), 2); };
      for (let i = 0; i < 60; i++) { const t = R(); tuft(w * (0.72 + 0.28 * t), 990 - t * 120 + R.in(0, 60), R.in(12, 30)); if (i % 2) tuft(w * 0.2 * t, 960 + t * 40 + R.in(0, 20), R.in(10, 24)); }
      for (let i = 0; i < 12; i++) { const t = R(); const x = w * (0.72 + 0.27 * t), y = 990 - t * 110 + R.in(0, 40), s = R.in(14, 34); disc(near, x, y, s * 1.4, s * 0.8, ramp(near, 0, y - s, 0, y + s, "#a8a8a0", "#50545c")); disc(near, x - s * 0.3, y - s * 0.4, s * 0.8, s * 0.24, "#7c985c"); }
      lantern(near, w * 0.775, 940, 1.35);
      lantern(near, w * 0.055, 965, 0.95);

      const petals = [["#ffe4ec", "#ffc4d6", "#f4a0bc", "#ffd4e0"], ["#e888a8", "#d87098", "#f0a0b8"]];
      const clouds = [];
      const wood = (d) => ["#5c3c3c", "#4c3034", "#44282c", "#3c2428", "#341f24", "#2c1a20", "#281820"][Math.min(6, d)];
      const leaf = (x, y) => clouds.push([x, y]);
      tree(near, R, w * 0.965, 900, 175, -Math.PI / 2 - 0.30, 44, 6, wood, leaf, 0.46);
      tree(near, R, w * 1.03, 330, 190, Math.PI + 0.12, 26, 5, wood, leaf, 0.36);
      for (const [x, y] of clouds) for (let i = 0; i < 7; i++) { const s = R.in(8, 24); near.globalAlpha = 0.6; disc(near, x + R.in(-26, 26), y + R.in(-18, 24), s, s * 0.8, R.pick(petals[1])); }
      for (const [x, y] of clouds) for (let i = 0; i < 24; i++) { const s = R.in(2.5, 8); near.globalAlpha = R.in(0.6, 1); disc(near, x + R.in(-34, 34), y + R.in(-28, 20), s, s * 0.8, R.pick(petals[0]), R() * 3); }
      near.globalAlpha = 1;
      grain(mid, R, 0, 300, w, 420, 1200, ["#203828", "#f0e0c0"], 3);
    },
  },
};
