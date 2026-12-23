import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line, jag, mountain } from "../../renderer/paint.js";

export default {
  id: "ice",
  name: "سرزمین یخ و شفق",
  note: "قله‌های یخی، برف آرام و شفق سبز و بنفش",
  // sky top, horizon, aurora green, aurora violet, snow lit, snow shade, ice deep, ice bright
  palette: {
    day: ["#5a94cc", "#f4dce0", "#7ce8c0", "#c0a0f0", "#ffffff", "#8cb0dc", "#1c5c84", "#a8e4f4"],
    night: ["#050a24", "#1c3864", "#2cf09c", "#a048f0", "#a8c4ec", "#2c4478", "#06203c", "#3c94b8"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 380, glsl: particles },
  art: {
    layers: 2,
    paint({ layers: [peaks, near], w, R }) {
      const back = { lit: "#a8c0e0", dark: "#7894c0", cap: ["#eef4ff", "#a8c0e4"], capAt: 0.6, rough: 0.35 };
      const front = { lit: "#8aa8d0", dark: "#466898", cap: ["#ffffff", "#8cacd8"], capAt: 0.62, rough: 0.35 };
      for (const [x, ww, h] of [[0.1, 520, 230], [0.33, 480, 270], [0.55, 560, 240], [0.8, 560, 330], [1.0, 480, 250]]) mountain(peaks, R, x * w, 645, ww, h, back);
      for (const [x, ww, h] of [[-0.02, 480, 270], [0.22, 340, 140], [0.44, 380, 130], [0.69, 520, 300], [0.93, 520, 220]]) mountain(peaks, R, x * w, 650, ww, h, front);
      // Snow-laden pines along the shore.
      const pine = (g, x, y, s) => {
        line(g, [[x, y], [x, y - s]], "#2c3450", s * 0.05);
        for (let i = 0; i < 7; i++) {
          const t = i / 7, b = s * 0.3 * (1 - t * 0.86), yy = y - s * (0.12 + t * 0.78), drop = s * 0.2;
          poly(g, [[x - b, yy + drop * 0.35], [x, yy - drop], [x + b, yy + drop * 0.35], [x + b * 0.4, yy + drop * 0.15], [x, yy + drop * 0.4], [x - b * 0.5, yy + drop * 0.15]], ramp(g, x - b, 0, x + b, 0, "#3c5c7c", "#1c3048"));
          poly(g, [[x - b, yy + drop * 0.35], [x, yy - drop], [x + b * 0.7, yy + drop * 0.05], [x, yy - drop * 0.35], [x - b * 0.5, yy + drop * 0.1]], "#e8f2ff");
        }
      };
      for (let i = 0; i < 46; i++) { const x = R() * w, e = Math.abs(x / w - 0.52) * 2; if (e > 0.25) pine(peaks, x, 652 + R() * 6, R.in(26, 60) * (0.5 + e * 0.8)); }
      // Banks of snow and tall ice in front.
      const bank = (pts) => {
        poly(near, pts, ramp(near, 0, 820, 0, 1000, "#f4faff", "#7c9ccc"));
      };
      const shard = (x, y, h, r, lean) => {
        const t = [x + lean, y - h];
        poly(near, [[x - r, y], [x - r * 0.8 + lean * 0.6, y - h * 0.7], t, [x, y]], ramp(near, 0, y - h, 0, y, "#e8fbff", "#58a4cc"));
        poly(near, [[x, y], t, [x + r * 0.7 + lean * 0.7, y - h * 0.62], [x + r, y]], ramp(near, 0, y - h, 0, y, "#8cd0ec", "#245c8c"));
        line(near, [[x, y], t], "#ffffffcc", 1.6);
      };
      for (let i = 0; i < 9; i++) shard(w * (0.8 + 0.025 * i) + R.in(-12, 12), 960 - i * 9, R.in(90, 270) * (0.55 + i / 14), R.in(20, 44), R.in(-14, 26));
      for (let i = 0; i < 4; i++) shard(w * (0.17 - 0.04 * i) + R.in(-9, 9), 970 - i * 12, R.in(50, 120), R.in(16, 28), R.in(-22, 6));
      bank([[-20, 1020], ...jag(R, [-20, 890], [w * 0.17, 930], 0.12, 4), ...jag(R, [w * 0.17, 930], [w * 0.42, 1016], 0.08, 5)]);
      bank([...jag(R, [w * 0.56, 1016], [w * 0.8, 930], 0.08, 5), ...jag(R, [w * 0.8, 930], [w + 20, 860], 0.12, 5), [w + 20, 1020]]);
      grain(near, R, 0, 800, w, 200, 900, ["#ffffff", "#a8c4e8"], 8);
    },
  },
};
