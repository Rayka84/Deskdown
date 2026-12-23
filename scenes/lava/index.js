import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line } from "../../renderer/paint.js";

export default {
  id: "lava",
  name: "سرزمین گدازه و صخره‌های سرخ",
  note: "رود گدازه، حباب و جرقه؛ آیکون‌ها روی بازالت",
  // sky top, horizon, smoke, far rock, near rock, lava deep, lava mid, lava hot
  palette: {
    day: ["#5a2a2c", "#e8823c", "#4a2a2a", "#7a3428", "#43241f", "#8c1a06", "#ff5a10", "#ffd070"],
    night: ["#0b0610", "#5e1c14", "#160c12", "#2c1014", "#150b0e", "#5c0d04", "#ff4a08", "#ffc45a"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 260, glsl: particles },
  art: {
    layers: 1,
    paint({ layers: [near], w, R }) {
      // Hexagonal basalt columns, back to front, framing the river.
      const column = (x, y, r, tone) => {
        const e = r * 0.34, c = mix("#2c1a1a", "#6b443a", tone);
        const top = [[-r, 0], [-r / 2, -e], [r / 2, -e], [r, 0], [r / 2, e], [-r / 2, e]].map(([a, b]) => [x + a, y + b]);
        poly(near, [top[0], top[5], [x - r / 2, 1010], [x - r, 1010]], ramp(near, 0, y, 0, 1000, mix(c, "#000000", 0.45), "#0d0606"));
        poly(near, [top[5], top[4], [x + r / 2, 1010], [x - r / 2, 1010]], ramp(near, 0, y, 0, 1000, mix(c, "#000000", 0.2), "#140808"));
        poly(near, [top[4], top[3], [x + r, 1010], [x + r / 2, 1010]], ramp(near, 0, y, 0, 1000, mix(c, "#000000", 0.6), "#080404"));
        poly(near, top, mix(c, "#d08a68", 0.35));
        line(near, [top[0], top[5], top[4], top[3]], "#e0a08055", 1.4);
        // Horizontal cooling joints.
        for (let j = y + R.in(30, 70); j < 1000; j += R.in(40, 110))
          line(near, [[x - r, j - e * 0.2], [x - r / 2, j + e * 0.8], [x + r / 2, j + e * 0.8], [x + r, j - e * 0.2]], "#00000066", 2);
      };
      const side = (from, dir, n, high) => {
        for (let row = 0; row < 4; row++)
          for (let i = 0; i < n; i++) {
            const r = 26 + row * 5, x = from + dir * (i * r * 1.55 + (row % 2) * r * 0.8);
            const fall = Math.pow(i / n, 1.4);
            column(x, 1000 - high * (1 - fall) * (1 - row * 0.2) * R.in(0.8, 1.12) + fall * 60, r, R.in(0.1, 0.7) * (1 - row * 0.12));
          }
      };
      side(-10, 1, 9, 330);
      side(w + 10, -1, 11, 470);
      grain(near, R, 0, 500, w, 500, 2600, ["#000000", "#a06048", "#1a0c0c"], 5);
    },
  },
};
