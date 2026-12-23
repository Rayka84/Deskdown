import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line, disc, halo, onto } from "../../renderer/paint.js";

export default {
  id: "bookshelf",
  name: "قفسه کتاب",
  note: "طبقه‌ها با شبکهٔ آیکون‌های شما هم‌تراز می‌شوند",
  // wood lit, wood dark, niche, window light, lamp, book red, book green, book blue
  palette: {
    day: ["#a86c3c", "#4c2c1c", "#2c1a14", "#fff0d0", "#ffd088", "#a03c30", "#4c7050", "#3c5c80"],
    night: ["#6c3c20", "#24120c", "#100808", "#7c98d8", "#ffb050", "#702420", "#2c4838", "#243c5c"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 150, glsl: particles },
  art: {
    layers: 2,
    glow: true,
    paint({ layers: [mid, near], glow, w, R, spot }) {
      const wood = (g, x0, x1, a = "#6c4024", b = "#b87c48") => ramp(g, x0, 0, x1, 0, mix(a, "#000000", 0.25), b, a);
      // Arched window: only the frame is painted, the view belongs to the shader.
      const wx = w * 0.735, wy = 420, ww = 118, wh = 250;
      const arch = (g, r, h) => { g.beginPath(); g.moveTo(wx - r, wy + h); g.lineTo(wx - r, wy - wh + ww); g.arc(wx, wy - wh + ww, r, Math.PI, 0); g.lineTo(wx + r, wy + h); g.closePath(); };
      arch(mid, ww + 26, 70); mid.fillStyle = wood(mid, wx - ww - 26, wx + ww + 26); mid.fill();
      arch(mid, ww + 15, 62); mid.strokeStyle = "#d8a060"; mid.lineWidth = 2.4; mid.stroke();
      mid.globalCompositeOperation = "destination-out"; arch(mid, ww, 50); mid.fill(); mid.globalCompositeOperation = "source-over";
      for (const k of [-0.36, 0.36]) line(mid, [[wx + k * ww, wy + 50], [wx + k * ww, wy - wh + 24]], "#5c3420", 7);
      for (const y of [wy - 34, wy - 118]) line(mid, [[wx - ww, y], [wx + ww, y]], "#5c3420", 7);
      mid.fillStyle = wood(mid, wx - 170, wx + 170, "#7c4c2c", "#d09458"); mid.fillRect(wx - ww - 42, wy + 48, ww * 2 + 84, 20);
      spot(wx, wy - wh / 2 + 50, ww / w, (wh + 0) / 1000 / 2 + 0.03);
      // Things on the sill.
      poly(mid, [[wx - 84, wy + 48], [wx - 92, wy + 16], [wx - 50, wy + 16], [wx - 58, wy + 48]], "#b86840"); for (let i = 0; i < 26; i++) { const a = R.in(-2.6, -0.5), l = R.in(20, 56); line(mid, [[wx - 71, wy + 16], [wx - 71 + Math.cos(a) * l, wy + 16 + Math.sin(a) * l]], R.pick(["#5c8848", "#7ca858", "#3c6838"]), 3.4); }
      mid.fillStyle = "#3c5470"; mid.fillRect(wx + 30, wy + 36, 66, 12); mid.fillStyle = "#9c4438"; mid.fillRect(wx + 36, wy + 25, 56, 11);

      // Rolling ladder on a brass rail.
      line(mid, [[-10, 62], [w + 10, 62]], "#7c5828", 9); line(mid, [[-10, 60], [w + 10, 60]], "#e8c070", 3);
      const lx = w * 0.555, top = 52, bot = 1010, skew = 82, half = 38;
      for (let i = 0; i < 13; i++) { const t = (i + 0.6) / 13, x = lx + skew * t, y = top + (bot - top) * t, h = half + t * 10; line(near, [[x - h, y + 4], [x + h, y + 4]], "#24140c", 12); line(near, [[x - h, y], [x + h, y]], "#a06838", 9); line(near, [[x - h, y - 3], [x + h, y - 3]], "#d89c5c", 2.4); }
      for (const k of [-1, 1]) { line(near, [[lx + k * half, top], [lx + skew + k * (half + 10), bot]], "#5c3820", 17); line(near, [[lx + k * half - 4, top], [lx + skew + k * (half + 10) - 4, bot]], "#c08850", 5); disc(near, lx + k * half, 60, 12, 12, "#c89c50"); disc(near, lx + k * half, 60, 5, 5, "#5c4420"); }

      // Desk with lamp, globe, open book, stacked books and a cup.
      const dy = 868, dx = w * 0.655;
      near.fillStyle = ramp(near, 0, dy, 0, 1000, "#7c4c2c", "#2c180e"); near.fillRect(dx, dy, w - dx + 10, 140);
      near.fillStyle = ramp(near, dx, 0, w, 0, "#a86c3c", "#d89858", "#a06838"); poly(near, [[dx - 14, dy + 8], [dx + 14, dy - 22], [w + 10, dy - 22], [w + 10, dy + 8]], near.fillStyle);
      near.fillStyle = "#5c3820"; near.fillRect(dx - 14, dy + 8, w - dx + 30, 14); line(near, [[dx - 14, dy + 8], [w + 10, dy + 8]], "#e8b070", 2);
      for (const k of [0.12, 0.56]) { const x = dx + (w - dx) * k, b = (w - dx) * 0.37; near.strokeStyle = "#24140c"; near.lineWidth = 3; near.strokeRect(x, dy + 38, b, 76); disc(near, x + b / 2, dy + 74, 8, 8, "#d8a850"); }
      const lampX = w * 0.925, ly = dy - 14;
      disc(near, lampX, ly, 40, 10, "#8c6428"); disc(near, lampX, ly - 5, 36, 9, "#d8a850"); poly(near, [[lampX - 5, ly - 8], [lampX - 4, ly - 104], [lampX + 4, ly - 104], [lampX + 5, ly - 8]], "#c89848");
      near.beginPath(); near.moveTo(lampX - 80, ly - 98); near.bezierCurveTo(lampX - 70, ly - 148, lampX - 30, ly - 160, lampX, ly - 160); near.bezierCurveTo(lampX + 30, ly - 160, lampX + 70, ly - 148, lampX + 80, ly - 98); near.closePath(); near.fillStyle = ramp(near, lampX - 80, 0, lampX + 80, 0, "#1c5c40", "#50b880", "#1c5c40"); near.fill();
      near.fillStyle = "#e8c070"; near.fillRect(lampX - 81, ly - 101, 162, 6); poly(glow, [[lampX - 76, ly - 99], [lampX + 76, ly - 99], [lampX + 62, ly - 122], [lampX - 62, ly - 122]], "#408058"); disc(glow, lampX, ly - 96, 40, 5, "#ffe0a0");
      line(near, [[lampX + 28, ly - 96], [lampX + 28, ly - 62]], "#e8c070", 1.6); disc(near, lampX + 28, ly - 60, 3.4, 3.4, "#e8c070");
      spot(lampX, ly - 92, 0, 1);
      halo(glow, lampX, ly - 80, 330, "#5c3410");
      const stack = (x, y, list) => { for (const [b, h, c, o] of list) { y -= h; near.fillStyle = ramp(near, 0, y, 0, y + h, mix(c, "#ffffff", 0.15), mix(c, "#000000", 0.35)); near.fillRect(x - b / 2 + o, y, b, h); near.fillStyle = "#e8d8b0"; near.fillRect(x + b / 2 + o - 6, y + 2.4, 6, h - 5); for (const q of [0.12, 0.78]) { near.fillStyle = "#e0b058"; near.fillRect(x - b / 2 + o + b * q, y, 3, h); } } return y; };
      const sy = stack(w * 0.985, dy - 16, [[112, 21, "#7c3028", 0], [100, 17, "#2c5048", 5], [92, 23, "#34486c", -4], [84, 15, "#a87838", 4]]);
      disc(near, w * 0.985, sy - 5, 21, 5, "#e8e0d0"); poly(near, [[w * 0.985 - 16, sy - 30], [w * 0.985 + 16, sy - 30], [w * 0.985 + 12, sy - 4], [w * 0.985 - 12, sy - 4]], "#f0e8d8"); disc(near, w * 0.985, sy - 30, 16, 4, "#5c3420");
      // Globe.
      const gx = w * 0.695, gy = dy - 92; near.strokeStyle = "#c89848"; near.lineWidth = 5; near.beginPath(); near.arc(gx, gy, 54, -1.2, 1.9); near.stroke(); disc(near, gx, gy, 46, 46, ramp(near, gx - 46, gy - 46, gx + 40, gy + 40, "#a8c8c0", "#5c8c94", "#24485c"));
      onto(near, () => { near.save(); near.beginPath(); near.arc(gx, gy, 46, 0, 7); near.clip(); for (const [a, b, s] of [[-14, -18, 19], [-4, 10, 12], [20, -8, 16], [26, 18, 9], [-32, 8, 9]]) for (let i = 0; i < 6; i++) disc(near, gx + a + R.in(-7, 7), gy + b + R.in(-8, 8), s * R.in(0.4, 0.8), s * R.in(0.3, 0.6), "#d8b878"); near.restore(); });
      line(near, [[gx, gy + 50], [gx, dy - 22]], "#a87838", 7); disc(near, gx, dy - 18, 32, 7, "#8c5c2c");
      disc(near, gx - 15, gy - 18, 10, 14, "#ffffff40", 0.6);
      // Open book: cover and page blocks; the turning leaf is drawn by the shader.
      const bx = w * 0.80, by = dy - 20;
      poly(near, [[bx - 104, by + 6], [bx - 90, by - 34], [bx + 90, by - 34], [bx + 104, by + 6]], "#6c2820");
      for (const k of [-1, 1]) { near.beginPath(); near.moveTo(bx, by + 2); near.quadraticCurveTo(bx + k * 46, by - 13, bx + k * 98, by + 2); near.lineTo(bx + k * 84, by - 36); near.quadraticCurveTo(bx + k * 42, by - 50, bx, by - 36); near.closePath(); near.fillStyle = ramp(near, bx, 0, bx + k * 98, 0, "#c8b088", "#fff4d8", "#f0dcb4"); near.fill(); for (let i = 0; i < 7; i++) line(near, [[bx + k * 14, by - 34 + i * 4.6], [bx + k * 48, by - 41 + i * 4.8], [bx + k * (80 + i * 1.6), by - 33 + i * 4.6]], "#6c544455", 1.4); }
      spot(bx, by - 18, 98 / w, 0.05);
      grain(near, R, w * 0.5, 0, w * 0.5, 1000, 1500, ["#24140c", "#e8b070"], 3);
    },
  },
};
