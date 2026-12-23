import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line, disc, onto } from "../../renderer/paint.js";

export default {
  id: "desert",
  name: "صحرای باستانی و اهرام",
  note: "معبد نیمه‌مدفون، غول‌های سنگی و گردباد شن",
  // sky top, horizon, sun/moon, dune lit, dune shade, far haze, stone, torch
  palette: {
    day: ["#4c9cc8", "#ffdca0", "#fff0c8", "#f4b868", "#a8602c", "#f0c088", "#8c5c34", "#ffb040"],
    night: ["#070c28", "#3c3464", "#c8d8ff", "#54547c", "#1c1c3c", "#40406c", "#2c2838", "#ff9430"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 260, glsl: particles },
  art: {
    layers: 2,
    glow: true,
    paint({ layers: [far, mid], glow, w, R }) {
      const pyramid = (x, y, h, broken) => {
        const b = h * 0.86, m = x + b * 0.3;
        poly(far, [[x - b, y], [x, y - h], [m, y + h * 0.05]], ramp(far, x - b, 0, m, 0, "#e8b878", "#ffdca0"));
        poly(far, [[m, y + h * 0.05], [x, y - h], [x + b, y]], ramp(far, m, 0, x + b, 0, "#a86c44", "#8c5438"));
        const n = Math.round(h / 7);
        for (let i = 1; i < n; i++) {
          const t = i / n, yy = y - h * (1 - t);
          line(far, [[x - b * t, yy], [x + (m - x) * t, yy + h * 0.05 * t], [x + b * t, yy]], "#5c301844", 1.2);
          for (let j = 0; j < 5; j++) if (R() < 0.35) { far.fillStyle = "#5c301833"; far.fillRect(x - b * t + R() * b * 1.9 * t, yy - 6, R.in(4, 14), 5); }
        }
        if (broken) for (let i = 0; i < 14; i++) { far.fillStyle = "#c08850"; const s = R.in(5, 12); far.fillRect(x + R.in(-0.5, 0.7) * b, y - h * R.in(0, 0.35), s, s * 0.7); }
        poly(far, [[x - b * 0.1, y - h * 0.885], [x, y - h], [x + b * 0.1, y - h * 0.885], [x + (m - x) * 0.11, y - h * 0.88]], "#ffe8b0");
      };
      pyramid(w * 0.36, 588, 150); pyramid(w * 0.6, 598, 300); pyramid(w * 0.8, 594, 210); pyramid(w * 0.47, 596, 90, true);

      const face = (x, wid) => ramp(mid, x - wid, 0, x + wid, 0, "#8c5434", "#e8b070", "#b87848");
      // Seated colossus, buried to the shins.
      const colossus = (x, y, s, damaged) => {
        mid.save(); mid.translate(x, y); mid.scale(s, s);
        const f = face(0, 70);
        poly(mid, [[-72, 10], [-72, -120], [-58, -230], [58, -230], [72, -120], [72, 10]], "#7c4c30");          // throne
        poly(mid, [[-60, 10], [-56, -112], [56, -112], [60, 10]], f);                                              // legs
        line(mid, [[0, 8], [0, -104]], "#5c3420", 5);
        poly(mid, [[-60, -96], [-58, -122], [58, -122], [60, -96]], "#f0bc7c");                                   // knees
        poly(mid, [[-48, -118], [-54, -206], [-30, -226], [30, -226], [54, -206], [48, -118]], f);                // torso
        for (const k of [-1, 1]) { poly(mid, [[k * 50, -208], [k * 66, -196], [k * 62, -132], [k * 44, -116], [k * 40, -130], [k * 48, -150]], k < 0 ? "#d49c60" : "#9c6440"); }
        if (!damaged) {
          poly(mid, [[-40, -214], [-36, -270], [-24, -300], [24, -300], [36, -270], [40, -214], [22, -222], [-22, -222]], ramp(mid, -40, 0, 40, 0, "#a06840", "#dca468", "#8c5434"));
          for (let i = 0; i < 6; i++) for (const k of [-1, 1]) line(mid, [[k * 25, -284 + i * 11], [k * (34 + i), -282 + i * 12]], "#5c342088", 3);
          poly(mid, [[-21, -286], [21, -286], [19, -244], [9, -228], [-9, -228], [-19, -244]], "#ecb878");          // face
          for (const k of [-1, 1]) { disc(mid, k * 9.5, -266, 5.5, 2.4, "#4c2818"); line(mid, [[k * 4, -273], [k * 15, -274]], "#7c4828", 2.4); }
          poly(mid, [[-3, -268], [3, -268], [5, -251], [-5, -251]], "#ffd09040"); line(mid, [[-7, -242], [7, -242]], "#6c3c24", 2.6);
          poly(mid, [[-4, -228], [4, -228], [5, -206], [-5, -206]], "#b87c4c");                                    // beard
          poly(mid, [[-24, -298], [-18, -334], [18, -334], [24, -298]], "#c89058");                                // crown
        } else poly(mid, [[-30, -224], [-22, -250], [-6, -240], [8, -258], [20, -236], [30, -224]], "#b07848");
        mid.restore();
      };
      const pillar = (x, y, h, r, broken) => {
        poly(mid, [[x - r, y], [x - r * 0.9, y - h], [x - r * 0.2, y - h - (broken ? r * 0.8 : 0)], [x + r * 0.9, y - h + (broken ? r * 0.6 : 0)], [x + r, y]], ramp(mid, x - r, 0, x + r, 0, "#94603c", "#eab478", "#7c4c30"));
        for (let k = 0; k < h / 36; k++) line(mid, [[x - r, y - k * 36 - 14], [x, y - k * 36 - 10], [x + r, y - k * 36 - 14]], "#5c342066", 2);
        // Rows of carved signs.
        for (let k = 0; k < h / 22; k++) for (const q of [-0.45, 0, 0.42]) if (R() < 0.7) { const a = x + q * r, b = y - k * 22 - 22; mid.fillStyle = "#6c3c2499"; const t = R(); if (t < 0.3) mid.fillRect(a - 2, b - 5, 4, 10); else if (t < 0.6) disc(mid, a, b, 4, 3, "#6c3c2499"); else poly(mid, [[a - 4, b + 4], [a, b - 5], [a + 4, b + 4]], "#6c3c2499"); }
        if (!broken) { poly(mid, [[x - r, y - h], [x - r * 1.6, y - h - r * 1.3], [x + r * 1.6, y - h - r * 1.3], [x + r, y - h]], ramp(mid, x - r, 0, x + r, 0, "#a87048", "#f0c084", "#8c5838")); mid.fillStyle = "#b47c4c"; mid.fillRect(x - r * 1.2, y - h - r * 1.7, r * 2.4, r * 0.45); }
      };
      const y = 800;
      // Temple gate with pylons.
      const px = w * 0.79;
      for (const k of [-1, 1]) {
        poly(mid, [[px + k * 34, y + 20], [px + k * 38, y - 250], [px + k * 142, y - 250], [px + k * 166, y + 20]], ramp(mid, px + k * 34, 0, px + k * 166, 0, ...(k < 0 ? ["#c88c58", "#f0bc80"] : ["#a86c44", "#84502f"])));
        mid.fillStyle = "#d8a064"; mid.fillRect(px + k * 90 - 58, y - 264, 116, 16);
        for (let r = 0; r < 4; r++) for (let q = 0; q < 6; q++) if (R() < 0.8) { mid.fillStyle = "#6c3c2466"; mid.fillRect(px + k * (52 + q * 15) - 3, y - 226 + r * 30, R.in(4, 9), R.in(8, 18)); }
        // A walking figure in sunk relief.
        const fx = px + k * 92; mid.strokeStyle = "#6c3c2488"; mid.lineWidth = 7; mid.beginPath(); mid.moveTo(fx - 16, y - 8); mid.lineTo(fx, y - 50); mid.lineTo(fx + 15, y - 8); mid.moveTo(fx, y - 50); mid.lineTo(fx, y - 86); mid.moveTo(fx - 18, y - 60); mid.lineTo(fx, y - 80); mid.lineTo(fx + 26, y - 72); mid.stroke(); disc(mid, fx + 2, y - 98, 8, 9, "#6c3c2488");
      }
      mid.fillStyle = "#2c1410"; mid.fillRect(px - 34, y - 176, 68, 200); mid.fillStyle = "#d8a064"; mid.fillRect(px - 46, y - 206, 92, 32);
      disc(mid, px, y - 190, 9, 9, "#ffd890"); poly(mid, [[px - 40, y - 192], [px - 9, y - 196], [px - 9, y - 184]], "#a86c44"); poly(mid, [[px + 40, y - 192], [px + 9, y - 196], [px + 9, y - 184]], "#a86c44");
      const lamp = (x, yy, s) => { const f = glow.createRadialGradient(x, yy, 0, x, yy, s); f.addColorStop(0, "#c87828"); f.addColorStop(0.3, "#5c3010"); f.addColorStop(1, "#000000"); glow.globalCompositeOperation = "lighter"; disc(glow, x, yy, s, s, f); };
      lamp(px, y - 40, 130); lamp(px - 190, y - 30, 80); lamp(px + 190, y - 30, 80);
      for (const k of [-190, 190]) { poly(mid, [[px + k - 5, y + 10], [px + k - 3, y - 34], [px + k + 3, y - 34], [px + k + 5, y + 10]], "#5c3420"); poly(mid, [[px + k - 13, y - 44], [px + k + 13, y - 44], [px + k + 7, y - 32], [px + k - 7, y - 32]], "#8c5834"); disc(glow, px + k, y - 48, 7, 12, "#ffd070"); }
      colossus(w * 0.655, y + 22, 1.0); colossus(w * 0.925, y + 26, 1.05, true);
      pillar(w * 0.53, y + 16, 190, 17); pillar(w * 0.485, y + 22, 120, 17, true); pillar(w * 0.445, y + 26, 60, 17, true);
      grain(mid, R, 0, 300, w, 560, 4200, ["#5c3420", "#ffd8a0", "#8c5434"], 4);
      onto(mid, () => { mid.fillStyle = ramp(mid, 0, y - 60, 0, y + 30, "#e8a86000", "#e8a860"); mid.fillRect(0, y - 60, w, 120); });
    },
  },
};
