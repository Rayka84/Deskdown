import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line, disc, halo } from "../../renderer/paint.js";

export default {
  id: "cyberpunk",
  name: "شهر سایبرپانک بارانی",
  note: "برج‌های نئونی، بیلبورد زنده و بازتاب روی آسفالت خیس",
  // sky top, skyline glow, magenta, cyan, amber, violet, asphalt, fog
  palette: {
    day: ["#3c4c70", "#c8a0b0", "#ff4a9c", "#30d0ec", "#ffb050", "#8a6cf0", "#2c3448", "#8c90b0"],
    night: ["#05060f", "#4c1c58", "#ff2a90", "#18d8f8", "#ffa030", "#7a40ff", "#07080f", "#2c1c4c"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 520, glsl: particles },
  art: {
    layers: 3,
    glow: true,
    paint({ layers: [far, mid, near], glow, w, R, spot }) {
      const neon = ["#ff2a90", "#18d8f8", "#ffa030", "#8a50ff", "#40f0a0"];
      const GROUND = 745;
      const tower = (g, x, wid, h, tone, lit, scale) => {
        const y = GROUND - h, side = wid * 0.24;
        g.fillStyle = ramp(g, x, 0, x + wid, 0, mix(tone, "#000000", 0.15), tone); g.fillRect(x, y, wid - side, h + 10);
        g.fillStyle = mix(tone, "#000000", 0.45); g.fillRect(x + wid - side, y, side, h + 10);
        glow.fillStyle = "#000000"; glow.fillRect(x, y, wid, h + 10);
        const kind = R();
        if (kind < 0.35) { poly(g, [[x, y], [x + wid * 0.3, y - wid * 0.4], [x + wid - side, y - wid * 0.4], [x + wid, y]], tone); poly(glow, [[x, y], [x + wid * 0.3, y - wid * 0.4], [x + wid - side, y - wid * 0.4], [x + wid, y]], "#000000"); }
        else if (kind < 0.7) for (const t of [0.25, 0.4]) { g.fillStyle = tone; g.fillRect(x + wid * t, y - wid * 0.5 * t * 2, wid * (0.9 - 2 * t) + 4, wid); }
        if (R() < 0.7) { const a = x + wid * R.in(0.3, 0.7), q = h * R.in(0.1, 0.24); line(g, [[a, y], [a, y - q]], mix(tone, "#000000", 0.3), 2.4 * scale); disc(glow, a, y - q, 3 * scale, 3 * scale, "#ff3040"); halo(glow, a, y - q, 16 * scale, "#501018"); }
        // Windows: rows with their own habit of being lit.
        const cw = 9 * scale, ch = 13 * scale, warm = R.pick(["#ffc878", "#a8d8ff", "#ffd8b0", "#80e8ff"]);
        for (let r = 0; r < h / ch - 1; r++) {
          const habit = R() < 0.18 ? 0.95 : lit * R();
          for (let c = 0; c < (wid - side) / cw - 1; c++) {
            const on = R() < habit, wx = x + cw * (c + 0.6), wy = y + ch * (r + 0.7);
            g.fillStyle = on ? mix(warm, tone, 0.35) : mix(tone, "#000010", 0.4); g.fillRect(wx, wy, cw * 0.56, ch * 0.5);
            if (on) { glow.fillStyle = mix("#000000", warm, R.in(0.25, 0.8)); glow.fillRect(wx, wy, cw * 0.56, ch * 0.5); }
          }
        }
        // Neon tube down one edge.
        if (R() < 0.6) { const c = R.pick(neon), ex = x + (R() < 0.5 ? 1 : wid - side); line(glow, [[ex, y + 6], [ex, GROUND - h * R.in(0.05, 0.4)]], c, 2.6 * scale); line(g, [[ex, y + 6], [ex, GROUND]], mix(c, tone, 0.5), 2 * scale); }
      };
      for (let x = -20; x < w; ) { const b = R.in(34, 74); tower(far, x, b, R.in(200, 470) * (0.7 + 0.5 * Math.sin((x / w) * 3)), R.pick(["#4c5478", "#585078", "#445c7c"]), 0.5, 0.6); x += b * R.in(0.7, 1.05); }
      const slots = [[-0.03, 150, 470], [0.09, 120, 380], [0.2, 92, 290], [0.33, 100, 350], [0.55, 110, 390], [0.64, 150, 560], [0.76, 126, 440], [0.86, 210, 660]];
      for (const [x, b, h] of slots) tower(mid, x * w, b, h, R.pick(["#2c3454", "#342c50", "#26384c"]), 0.62, 1);

      // Signs: vertical boards with invented glyphs, and frames for the live billboards.
      const sign = (x, y, bw, bh, c) => {
        mid.fillStyle = "#0c0e1c"; mid.fillRect(x, y, bw, bh); glow.fillStyle = mix("#000000", c, 0.13); glow.fillRect(x, y, bw, bh);
        halo(glow, x + bw / 2, y + bh / 2, bh * 0.75, mix("#000000", c, 0.3));
        for (const [g, k] of [[glow, c], [mid, mix(c, "#ffffff", 0.25)]]) { g.strokeStyle = k; g.lineWidth = 3; g.strokeRect(x, y, bw, bh); }
        const n = Math.floor(bh / bw), s = bw * 0.62;
        for (let i = 0; i < n; i++) {
          const gx = x + (bw - s) / 2, gy = y + (i + 0.5) * (bh / n) - s / 2;
          const strokes = Array.from({ length: 5 }, () => (R() < 0.5 ? [[gx, gy + s * R()], [gx + s * R.in(0.6, 1), gy + s * R()]] : [[gx + s * R(), gy], [gx + s * R(), gy + s]]));
          for (const st of strokes) for (const [g, k] of [[glow, mix(c, "#ffffff", 0.35)], [mid, mix(c, "#ffffff", 0.5)]]) line(g, st, k, 3.4);
        }
      };
      sign(w * 0.627, 330, 34, 210, neon[0]); sign(w * 0.755, 420, 30, 170, neon[1]); sign(w * 0.325, 470, 28, 150, neon[2]); sign(w * 0.182, 440, 28, 170, neon[3]); sign(w * 0.545, 520, 26, 120, neon[4]);
      const board = (x, y, bw, bh, kind) => {
        mid.fillStyle = "#0a0c18"; mid.fillRect(x - 7, y - 7, bw + 14, bh + 14); glow.fillStyle = "#000000"; glow.fillRect(x - 7, y - 7, bw + 14, bh + 14);
        for (const t of [0.25, 0.75]) line(mid, [[x + bw * t, y + bh + 6], [x + bw * t, y + bh + 40]], "#1c2238", 7);
        spot(x + bw / 2, y + bh / 2, bw / 2 / w, bh / 2 / 1000); spot(0, 0, kind, 1);
      };
      board(w * 0.875, 180, 150, 230, 0); board(w * 0.655, 262, 124, 78, 1); board(w * 0.43, 470, 150, 84, 2);
      grain(mid, R, 0, 60, w, 700, 1500, ["#000010", "#6070a0"], 5);

      mid.fillStyle = ramp(mid, 0, GROUND - 4, 0, 790, "#3c4460", "#1c2034"); mid.fillRect(-10, GROUND - 4, w + 20, 50);
      glow.fillStyle = "#000"; glow.fillRect(-10, GROUND - 4, w + 20, 50);
      for (let x = 0; x < w; x += 46) line(mid, [[x, GROUND], [x - 14, 790]], "#10142488", 2);
      // Street level: a canopy, cables, a noodle stand.
      for (let i = 0; i < 5; i++) { const y0 = R.in(300, 480), x0 = R.in(-0.05, 0.5) * w, x1 = x0 + R.in(0.3, 0.6) * w, y1 = R.in(300, 480); near.beginPath(); near.moveTo(x0, y0); near.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 70, x1, y1); near.strokeStyle = "#080a14"; near.lineWidth = 2.6; near.stroke(); }
      const sx = w * 0.42, sy = GROUND + 34;
      near.fillStyle = "#12121f"; near.fillRect(sx - 95, sy - 128, 190, 128);
      near.fillStyle = ramp(near, 0, sy - 100, 0, sy - 46, "#ffd090", "#ff9048"); near.fillRect(sx - 82, sy - 98, 164, 52);
      glow.fillStyle = "#c06828"; glow.fillRect(sx - 82, sy - 98, 164, 52); halo(glow, sx, sy - 70, 210, "#5c2c10");
      for (const [px, s] of [[-46, 1], [4, 1.08], [44, 0.94]]) { for (const [g, c] of [[near, "#1c1420"], [glow, "#000000"]]) { disc(g, sx + px, sy - 76, 9 * s, 10 * s, c); poly(g, [[sx + px - 17 * s, sy - 44], [sx + px - 12 * s, sy - 66], [sx + px + 12 * s, sy - 66], [sx + px + 17 * s, sy - 44]], c); } }
      for (let i = 0; i < 9; i++) poly(near, [[sx - 105 + i * 23.4, sy - 100], [sx - 98 + i * 21.8, sy - 138], [sx - 98 + (i + 1) * 21.8, sy - 138], [sx - 105 + (i + 1) * 23.4, sy - 100]], i % 2 ? "#d02c5c" : "#e8e0e8");
      for (const k of [-62, 0, 62]) { disc(near, sx + k, sy - 88, 7, 9, "#ff5040"); disc(glow, sx + k, sy - 88, 7, 9, "#ff5040"); }
      near.fillStyle = "#282438"; near.fillRect(sx - 100, sy - 48, 200, 12);
      // Lamp posts.
      for (const [x, k] of [[w * 0.29, 1], [w * 0.6, -1]]) { line(near, [[x, sy + 6], [x, sy - 215], [x + k * 40, sy - 230]], "#10121e", 6); near.fillStyle = "#e0f4ff"; near.fillRect(x + k * 40 - 15, sy - 232, 30, 5); glow.fillStyle = "#a8e4ff"; glow.fillRect(x + k * 40 - 15, sy - 232, 30, 5); halo(glow, x + k * 40, sy - 225, 90, "#28506c"); }
    },
  },
};
