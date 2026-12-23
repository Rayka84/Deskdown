import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line, disc, mountain, halo, jag, onto } from "../../renderer/paint.js";

// Mahallat, Iran: chrysanthemum fields and red willow, travertine quarries, the two standing
// columns of Khorheh, the Atashkuh fire temple, warm springs and halva ardeh.
export default {
  id: "mahallat",
  name: "شهر محلات",
  note: "باغ داوودی، بید قرمز، ستون‌های خورهه، چشمه و حلوا ارده",
  // sky top, horizon, haze, travertine, gold bloom, pink bloom, spring water, lamp
  palette: {
    day: ["#5ca8dc", "#ffe8cc", "#d8c8c8", "#e8d8b8", "#ffc030", "#f07cb0", "#58c8c8", "#ffc870"],
    night: ["#0a1434", "#5c4478", "#3c3868", "#6c6888", "#c88428", "#a0508c", "#1c607c", "#ffb050"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 170, glsl: particles },
  art: {
    layers: 3,
    glow: true,
    paint({ layers: [far, mid, near], glow, w, R, spot }) {
      // Mountains; two of them cut into the bright steps of stone quarries.
      const rock = { lit: "#c8a890", dark: "#947c80", rough: 0.35 };
      for (const [x, ww, h] of [[0.08, 620, 210], [0.34, 560, 170], [0.52, 640, 260], [0.98, 620, 250]]) mountain(far, R, x * w, 610, ww, h, rock);
      mountain(far, R, w * 0.77, 612, 700, 310, { lit: "#d0b098", dark: "#98807c", rough: 0.3 });
      const quarry = (x, y, wid, n) => {
        for (let i = 0; i < n; i++) {
          const b = wid * (1 - i * 0.12), yy = y - i * 19, x0 = x - b / 2 + i * 9;
          poly(far, [[x0, yy], [x0 + 7, yy - 18], [x0 + b, yy - 18], [x0 + b + 5, yy]], ramp(far, x0, 0, x0 + b, 0, "#fff4e0", "#f0dcc0", "#c8b098"));
          line(far, [[x0 + 6, yy - 18], [x0 + b, yy - 18]], "#ffffff", 1.6);
          for (let k = 0; k < b / 17; k++) line(far, [[x0 + 9 + k * 17, yy - 16], [x0 + 8 + k * 17, yy]], "#a08c7455", 1.4);
        }
        // Cut blocks waiting and a crane.
        for (let i = 0; i < 6; i++) { far.fillStyle = R.pick(["#fff0d8", "#e0ccb0"]); far.fillRect(x - wid / 2 + R() * wid, y + R.in(1, 8), 15, 9); }
        line(far, [[x + wid * 0.36, y], [x + wid * 0.36, y - 92]], "#5c5460", 3); line(far, [[x + wid * 0.36, y - 88], [x + wid * 0.04, y - 128]], "#d08838", 3.4); line(far, [[x + wid * 0.05, y - 127], [x + wid * 0.05, y - 84]], "#5c5460", 1.4); far.fillStyle = "#fff0d8"; far.fillRect(x + wid * 0.05 - 7, y - 84, 14, 9);
      };
      quarry(w * 0.76, 560, 190, 8); quarry(w * 0.50, 565, 120, 5);
      grain(far, R, 0, 280, w, 340, 1700, ["#fff0d8", "#6c5860", "#d89c78"], 4);

      // Low hills, orchards, the town's rooftops, and Atashkuh's broken vaults.
      const hills = jag(R, [-20, 628], [w + 20, 622], 0.05, 6);
      poly(mid, [[-20, 1020], ...hills, [w + 20, 1020]], ramp(mid, 0, 615, 0, 1000, "#a8a468", "#5c7440"));
      for (let i = 0; i < 80; i++) { const x = R() * w, s = R.in(6, 15); disc(mid, x, 630 - s * 0.5 + R.in(-2, 8), s, s * 0.9, R.pick(["#5c7c4c", "#7c9454", "#b89848", "#4c6c4c", "#c87c48"])); }
      for (let i = 0; i < 24; i++) { const x = w * R.in(0.3, 0.5), y = 634 + R.in(-3, 8), b = R.in(12, 22), h = R.in(11, 20); mid.fillStyle = R.pick(["#e8d4b0", "#d8bc94", "#f0e0c4"]); mid.fillRect(x, y - h, b, h); mid.fillStyle = "#6c5450"; mid.fillRect(x + b * 0.3, y - h * 0.7, 3.4, 5); glow.fillStyle = "#a87030"; glow.fillRect(x + b * 0.3, y - h * 0.7, 3.4, 5); if (R() < 0.3) { mid.beginPath(); mid.arc(x + b / 2, y - h, b * 0.36, Math.PI, 0); mid.fillStyle = "#58a0a0"; mid.fill(); } }
      const ax = w * 0.40, ay = 622;
      const vault = (x, r, h, broken) => {
        mid.fillStyle = ramp(mid, x - r, 0, x + r, 0, "#d8b48c", "#a88468"); mid.beginPath(); mid.moveTo(x - r * 1.5, ay + 14); mid.lineTo(x - r * 1.45, ay - h); mid.lineTo(x - r * 0.4, ay - h - r * (broken ? 0.5 : 0.85)); mid.lineTo(x + r * 0.5, ay - h - r * 0.72); mid.lineTo(x + r * 1.45, ay - h + (broken ? r * 0.7 : 0)); mid.lineTo(x + r * 1.5, ay + 14);
        mid.lineTo(x + r, ay + 14); mid.lineTo(x + r, ay - h * 0.42); mid.quadraticCurveTo(x + r * 0.9, ay - h * 0.95, x, ay - h * 1.02); mid.quadraticCurveTo(x - r * 0.9, ay - h * 0.95, x - r, ay - h * 0.42); mid.lineTo(x - r, ay + 14); mid.closePath(); mid.fill();
      };
      vault(ax, 26, 66); vault(ax + 66, 21, 52, true); vault(ax - 62, 19, 42, true);
      halo(glow, ax, ay - 14, 60, "#6c3410"); poly(glow, [[ax - 7, ay + 8], [ax, ay - 18], [ax + 7, ay + 8]], "#ffa040"); poly(mid, [[ax - 6, ay + 10], [ax, ay - 12], [ax + 6, ay + 10]], "#ffb060");

      // Rows of red willow: upright scarlet shoots.
      const willow = (g, x, y, s) => {
        for (let i = 0; i < 34; i++) {
          const a = R.in(-0.62, 0.62), l = s * R.in(0.62, 1.05) * (1 - Math.abs(a) * 0.28), ex = x + Math.sin(a) * l, ey = y - Math.cos(a) * l;
          g.beginPath(); g.moveTo(x + a * s * 0.12, y); g.quadraticCurveTo(x + a * s * 0.32, y - l * 0.55, ex, ey);
          g.strokeStyle = R.pick(["#c82c24", "#e04430", "#a01c20", "#f06840"]); g.lineWidth = Math.max(1, s * 0.022); g.stroke();
          if (R() < 0.6) disc(g, ex, ey, s * 0.022, s * 0.05, R.pick(["#ffb090", "#e8c070", "#f08060"]), a);
        }
        disc(g, x, y, s * 0.2, s * 0.05, "#5c3828");
      };
      for (const [y, s, n] of [[652, 34, 34], [672, 46, 25], [698, 64, 18]]) for (let i = 0; i < n; i++) { const x = ((i + R.in(-0.15, 0.15)) / n) * w * 1.03; if (y > 690 && x > w * 0.46 && x < w * 0.66) continue; willow(mid, x, y, s * R.in(0.85, 1.15)); }

      // Khorheh: stepped base and two tall slender columns with scrolled capitals.
      const kx = w * 0.565, ky = 742;
      const stone = (g, x, r) => ramp(g, x - r, 0, x + r, 0, "#b89c7c", "#fff4dc", "#f0dcb8", "#a08468");
      for (const [b, t] of [[150, 0], [126, 15], [104, 30]]) { mid.fillStyle = ramp(mid, kx - b, 0, kx + b, 0, "#c8b090", "#fff0d4", "#c0a484"); mid.fillRect(kx - b, ky - t - 15, b * 2, 16); line(mid, [[kx - b, ky - t - 15], [kx + b, ky - t - 15]], "#fffaf0", 2); for (let i = 0; i < b / 12; i++) line(mid, [[kx - b + i * 25 + t, ky - t - 13], [kx - b + i * 25 + t, ky - t]], "#8c745c66", 1.6); }
      const column = (x, h, r) => {
        const y = ky - 45;
        mid.fillStyle = stone(mid, x, r * 1.5); mid.fillRect(x - r * 1.6, y - 13, r * 3.2, 14); disc(mid, x, y - 15, r * 1.42, 6, stone(mid, x, r * 1.4)); disc(mid, x, y - 24, r * 1.22, 5, stone(mid, x, r * 1.2));
        poly(mid, [[x - r, y - 24], [x - r * 0.8, y - h], [x + r * 0.8, y - h], [x + r, y - 24]], stone(mid, x, r));
        // Drums are stacked stones; travertine banding and pits.
        for (let i = 1; i < 7; i++) { const yy = y - 24 - (h - 24) * i / 7 + R.in(-6, 6); line(mid, [[x - r, yy], [x, yy + 2.4], [x + r, yy]], "#8c705877", 2); }
        for (let i = 0; i < 46; i++) disc(mid, x + R.in(-0.8, 0.8) * r, y - R.in(28, h), R.in(1.5, 6), 1.1, R.pick(["#a08464", "#c8a880", "#fffaf0"]));
        const t = y - h;
        poly(mid, [[x - r * 0.85, t], [x - r * 1.35, t - 13], [x + r * 1.35, t - 13], [x + r * 0.85, t]], stone(mid, x, r * 1.3));
        for (const k of [-1, 1]) { disc(mid, x + k * r * 1.28, t - 12, 10, 10, stone(mid, x + k * r * 1.28, 10)); mid.strokeStyle = "#9c8060"; mid.lineWidth = 2; mid.beginPath(); mid.arc(x + k * r * 1.28, t - 12, 6, 0, 5); mid.stroke(); disc(mid, x + k * r * 1.28, t - 12, 2.4, 2.4, "#9c8060"); }
        mid.fillStyle = stone(mid, x, r * 1.7); mid.fillRect(x - r * 1.75, t - 32, r * 3.5, 11); poly(mid, [[x - r * 1.5, t - 32], [x - r * 1.1, t - 41], [x + r * 0.6, t - 38], [x + r * 1.3, t - 32]], "#e8d4b0");
      };
      column(kx - 50, 372, 19); column(kx + 52, 340, 19);
      for (const [x, y, r] of [[kx - 128, ky + 10, 19], [kx + 145, ky + 12, 21], [kx + 104, ky - 44, 15]]) { mid.save(); mid.translate(x, y); mid.fillStyle = ramp(mid, 0, -r, 0, r, "#fff4dc", "#a88c6c"); mid.fillRect(-r * 1.7, -r, r * 3.0, r * 2); mid.restore(); disc(mid, x + r * 1.3, y, r * 0.42, r, "#fff0d4"); disc(mid, x + r * 1.3, y, r * 0.2, r * 0.5, "#c8ac88"); }
      halo(glow, kx, ky - 40, 200, "#4c2c10");
      for (const k of [-86, 0, 88]) disc(glow, kx + k, ky - 45, 9, 4, "#ffd080");

      // Field: rows of chrysanthemum converge toward the columns.
      const POOL = [w * 0.375, 868, w * 0.092, 40];
      const inPool = (x, y, m = 1) => ((x - POOL[0]) / (POOL[2] + 40 * m)) ** 2 + ((y - POOL[1]) / (POOL[3] + 26 * m)) ** 2 < 1;
      const blooms = [["#ffc83c", "#e08818"], ["#f484b4", "#b84480"], ["#ffffff", "#d8c8c8"], ["#c04c8c", "#802858"], ["#ff8c3c", "#c04c18"], ["#fff0a0", "#d8b040"], ["#9c50a8", "#5c2870"]];
      const vx = w * 0.52, vy = 610;
      for (let y = 752; y < 1040; ) {
        const z = (y - vy) / 400, step = 4 + z * 24;
        for (let k = -26; k <= 26; k++) {
          const x = vx + k * z * 190, [c, d] = blooms[(k + 70) % 7];
          for (let q = -3; q <= 3; q++) {
            const fx = x + (q / 3) * z * 66 + R.in(-5, 5) * z, fy = y + R.in(-6, 6) * z, s = (4.4 + 20 * z) * R.in(0.7, 1.05) * (0.92 - Math.abs(q) * 0.1);
            if (fx < -30 || fx > w + 30 || inPool(fx, fy)) continue;
            const g = y > 905 ? near : mid;
            if (R() < 0.5) disc(g, fx + R.in(-1, 1) * s, fy + s * 1.0, s * 1.2, s * 0.7, R.pick(["#3c6034", "#54783c", "#2c4c2c"]));
            disc(g, fx, fy + s * 0.18, s, s * 0.8, d);
            if (s < 9) { disc(g, fx, fy - s * 0.1, s * 0.82, s * 0.62, c); continue; }
            // Big enough to have petals.
            for (const [rr, n, col] of [[1.02, 18, mix(d, c, 0.35)], [0.78, 15, mix(d, c, 0.75)], [0.5, 11, c], [0.28, 7, mix(c, "#ffffff", 0.35)]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + R() * 0.3; disc(g, fx + Math.cos(a) * s * rr * 0.62, fy + Math.sin(a) * s * rr * 0.48, s * rr * 0.42, s * 0.12, col, Math.atan2(Math.sin(a) * 0.78, Math.cos(a))); }
          }
        }
        y += step;
      }

      // Spring: terraced travertine basin.
      for (const [dx, dy, k] of [[0, 0, 1.24], [0, -5, 1.12]]) disc(mid, POOL[0] + dx, POOL[1] + dy + 12, POOL[2] * k, POOL[3] * k + 5, ramp(mid, POOL[0] - POOL[2], 0, POOL[0] + POOL[2], 0, "#c0a484", "#fff4e0", "#c8ac88"));
      for (let i = 0; i < 80; i++) { const a = R() * 6.283, q = R.in(1.02, 1.2); disc(mid, POOL[0] + Math.cos(a) * POOL[2] * q, POOL[1] + 8 + Math.sin(a) * POOL[3] * q, R.in(7, 22), R.in(2.4, 6), R.pick(["#fff8e8", "#e0c8a4", "#c8ac84", "#f0b888"])); }
      disc(mid, POOL[0], POOL[1], POOL[2] * 1.02, POOL[3] * 1.02, "#5c9c98");
      spot(POOL[0], POOL[1], POOL[2] / w, POOL[3] / 1000);

      // The halva ardeh stall.
      const bx = w * 0.845, by = 850, b = 118;
      disc(near, bx, by + 6, b * 1.25, 14, "#2c301c66");
      near.fillStyle = ramp(near, 0, by - 190, 0, by - 60, "#6c4028", "#40241c"); near.fillRect(bx - b, by - 190, b * 2, 130);
      halo(glow, bx, by - 130, 230, "#80481c"); glow.fillStyle = "#6c3c14"; glow.fillRect(bx - b + 8, by - 170, b * 2 - 16, 108);
      // Shelves with jars and boxes.
      for (const yy of [by - 132, by - 98]) { near.fillStyle = "#a8703c"; near.fillRect(bx - b + 8, yy, b * 2 - 16, 5); for (let i = 0; i < 13; i++) { const x = bx - b + 16 + i * 16, h = R.in(14, 24); near.fillStyle = R.pick(["#e8b050", "#f4e0b8", "#c85c3c", "#7ca8a0", "#d89038"]); near.fillRect(x, yy - h, 11, h); near.fillStyle = "#fff0d0"; near.fillRect(x, yy - h * 0.62, 11, 4); } }
      // Counter in travertine with trays of halva, sesame and pistachio.
      near.fillStyle = ramp(near, bx - b, 0, bx + b, 0, "#d0b48c", "#fff4dc", "#c0a078"); near.fillRect(bx - b * 1.08, by - 64, b * 2.16, 66);
      for (let i = 0; i < 9; i++) line(near, [[bx - b * 1.08, by - 52 + i * 7], [bx + b * 1.08, by - 53 + i * 7 + R.in(-2, 2)]], "#a8886055", R.in(1, 3));
      near.fillStyle = "#fffaf0"; near.fillRect(bx - b * 1.13, by - 72, b * 2.26, 10);
      for (let i = 0; i < 5; i++) { const x = bx - 92 + i * 46; disc(near, x, by - 74, 20, 6, "#c08848"); poly(near, [[x - 15, by - 75], [x - 12, by - 92], [x + 12, by - 92], [x + 15, by - 75]], ramp(near, 0, by - 92, 0, by - 75, "#fce8b8", "#d8a860")); for (let k = 0; k < 9; k++) disc(near, x + R.in(-11, 11), by - 91 + R.in(-1, 6), 1.9, 1.3, R.pick(["#7ca048", "#fffae8", "#a86c30"])); }
      for (const k of [-1, 1]) { near.fillStyle = "#7c4828"; near.fillRect(bx + k * b * 1.02 - 5, by - 215, 10, 215); }
      // Striped awning.
      const ax0 = bx - b * 1.2, aw = b * 2.4;
      for (let i = 0; i < 10; i++) { const x = ax0 + (i * aw) / 10, u = aw / 10; near.fillStyle = i % 2 ? "#fff4e0" : "#c03c34"; near.beginPath(); near.moveTo(bx - b + (i * b * 2) / 10, by - 238); near.lineTo(bx - b + ((i + 1) * b * 2) / 10, by - 238); near.lineTo(x + u, by - 190); near.arc(x + u / 2, by - 190, u / 2, 0, Math.PI); near.closePath(); near.fill(); }
      // Sign board.
      near.fillStyle = "#1c5c60"; near.beginPath(); near.roundRect(bx - 92, by - 290, 184, 50, 9); near.fill(); near.strokeStyle = "#f0c868"; near.lineWidth = 3.4; near.stroke();
      near.font = "700 31px Vazirmatn, Tahoma, sans-serif"; near.textAlign = "center"; near.textBaseline = "middle"; near.fillStyle = "#fff0c8"; near.direction = "rtl"; near.fillText("حلوا ارده", bx, by - 263);
      glow.font = near.font; glow.textAlign = "center"; glow.textBaseline = "middle"; glow.direction = "rtl"; glow.fillStyle = "#a07028"; glow.fillText("حلوا ارده", bx, by - 263);
      for (let i = 0; i < 7; i++) { const x = bx - 102 + i * 34, y = by - 176 + Math.sin((i / 6) * Math.PI) * 11; disc(near, x, y, 5.5, 7, "#ffe0a0"); disc(glow, x, y, 5.5, 7, "#ffd080"); halo(glow, x, y, 34, "#5c3410"); }
      // Pots of flowers beside it, willow in the corners.
      for (const [x, s] of [[bx - 158, 1], [bx + 152, 1.1], [bx - 196, 0.8]]) { poly(near, [[x - 21 * s, by - 22], [x + 21 * s, by - 22], [x + 15 * s, by + 14], [x - 15 * s, by + 14]], ramp(near, x - 20, 0, x + 20, 0, "#a84c30", "#e07c50", "#8c3c28")); for (let i = 0; i < 26; i++) { const [c] = R.pick(blooms), a = x + R.in(-27, 27) * s, y = by - 32 - R() * 27 * s; disc(near, a, y, 7, 6, R() < 0.35 ? "#4c7038" : c); } }
      willow(near, w * 0.985, 905, 190); willow(near, w * 0.955, 925, 140);
      onto(near, () => { near.globalAlpha = 0.25; near.fillStyle = ramp(near, 0, 940, 0, 1000, "#1c301c00", "#1c301c"); near.fillRect(0, 940, w, 60); });
    },
  },
};
