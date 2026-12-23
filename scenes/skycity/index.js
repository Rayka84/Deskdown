import background from "./background.glsl";
import platform from "./platform.glsl";
import particles from "./particles.glsl";
import { poly, ramp, grain, mix, line, jag, disc, halo } from "../../renderer/paint.js";

export default {
  id: "skycity",
  name: "شهر شناور در آسمان",
  note: "جزیره‌های معلق در نور طلایی، آبشار و کشتی‌های پرنده",
  // sky top, sky low, gold, cloud lit, cloud shade, cloud deep, waterfall, haze
  palette: {
    day: ["#4a8fd0", "#ffd9a0", "#ffc04a", "#fff2dc", "#c89ab0", "#5a5684", "#e8f8ff", "#ffe2b8"],
    night: ["#0a0f2e", "#4a3a78", "#ffb04a", "#8c8ac8", "#3a3a70", "#171838", "#a8c4ff", "#4a4684"],
  },
  background,
  platform: { glsl: platform },
  particles: { count: 130, glsl: particles },
  art: {
    layers: 2,
    glow: true,
    sprites: true,
    paint({ layers: [far, mid], glow, sprites, w, R, spot }) {
      const tower = (g, x, y, s, bright) => {
        const h = s * R.in(1.4, 3.4), b = s * R.in(0.24, 0.4);
        poly(g, [[x - b, y], [x - b * 0.82, y - h], [x + b * 0.82, y - h], [x + b, y]], ramp(g, x - b, 0, x + b, 0, "#b98a78", "#fff0d4", "#ffe0b0"));
        g.fillStyle = "#e0a850";
        for (const f of [0.35, 0.7, 1]) g.fillRect(x - b * 0.98, y - h * f, b * 1.96, s * 0.05);
        g.fillStyle = "#5a4a70";
        glow.fillStyle = bright ? "#ffb850" : "#8a5c20";
        for (let i = 0; i < 4; i++)
          for (const sx of [-0.4, 0.12])
            for (const t of [g, glow]) { t.beginPath(); t.roundRect(x + sx * b * 1.2, y - h * (0.16 + i * 0.21) - s * 0.12, b * 0.34, s * 0.15, [b, b, 0, 0]); t.fill(); }
        if (R() < 0.55) {
          const r = b * 1.12, t = y - h;
          g.beginPath();
          g.moveTo(x - r, t);
          g.bezierCurveTo(x - r * 1.35, t - r * 1.1, x - r * 0.2, t - r * 1.3, x, t - r * 2.3);
          g.bezierCurveTo(x + r * 0.2, t - r * 1.3, x + r * 1.35, t - r * 1.1, x + r, t);
          g.fillStyle = ramp(g, x - r, 0, x + r, 0, "#3e7f96", "#8fd6d4", "#e8c878");
          g.fill();
          line(g, [[x, t - r * 2.2], [x, t - r * 3]], "#f0c060", s * 0.03);
        } else {
          const t = y - h;
          poly(g, [[x - b * 1.15, t], [x, t - b * 3.6], [x + b * 1.15, t]], ramp(g, x - b, 0, x + b, 0, "#7a4a66", "#d8786a", "#ffb878"));
          line(g, [[x, t - b * 3.5], [x, t - b * 4.6]], "#f0c060", s * 0.03);
          poly(g, [[x, t - b * 4.6], [x + b * 1.2, t - b * 4.25], [x, t - b * 3.9]], "#ffd070");
        }
      };
      const island = (g, x, y, r, bright, falls) => {
        // A cone of broken rock with facets, buildings behind the front edge of the lawn.
        const tip = [x + R.in(-0.1, 0.1) * r, y + r * R.in(0.95, 1.25)];
        const body = [...jag(R, [x - r, y], tip, 0.34, 5), ...jag(R, tip, [x + r, y], 0.34, 5)];
        poly(g, body, ramp(g, x - r, 0, x + r, 0, "#54406a", "#8a6a80", "#d89c78"));
        g.save();
        poly(g, body);
        g.clip();
        for (let i = 0; i < 18; i++) {
          const a = x + R.in(-1, 0.9) * r, b = y + R.in(0, 0.5) * r;
          poly(g, [[a, b], [a + r * R.in(0.06, 0.2), b + r * 0.03], [a + (x - a) * 0.45, b + r * R.in(0.3, 0.8)]], R() < 0.5 ? "#2c204266" : "#ffc89038");
        }
        g.restore();
        for (let i = 0; i < 5; i++) {
          const s = r * R.in(0.03, 0.08), a = x + R.in(-0.8, 0.8) * r, b = y + r * R.in(0.9, 1.5);
          poly(g, [[a - s, b], [a, b - s * 0.5], [a + s, b], [a + s * 0.2, b + s * 1.7]], "#8a6a80");
        }
        const n = Math.round(4 + r / 26);
        for (let i = 0; i < n; i++) {
          const t = ((i + 0.5) / n) * 2 - 1;
          tower(g, x + t * r * 0.72, y + r * 0.03, r * 0.24 * (1.25 - Math.abs(t) * 0.75) * R.in(0.7, 1.15), bright);
        }
        disc(g, x, y, r, r * 0.13, ramp(g, 0, y - r * 0.13, 0, y + r * 0.13, "#8fae5a", "#4c7a4c"));
        for (let i = 0; i < r * 0.9; i++) {
          const a = R.in(-1, 1), q = Math.sqrt(1 - a * a) * 0.13 * r, s = r * R.in(0.02, 0.055);
          disc(g, x + a * r * 0.98, y + R.in(0.1, 1) * q, s, s * 0.8, R.pick(["#3c6a44", "#5c8a4c", "#88a850", "#c8b45a", "#e09a80"]));
        }
        for (const f of falls) {
          const fx = x + f * r, fy = y + Math.sqrt(1 - f * f) * r * 0.11;
          spot(fx, fy, (r * 0.055) / w, (r * 1.7) / 1000);
          disc(g, fx, fy - 1, r * 0.06, r * 0.02, "#e8f8ff");
        }
      };
      island(far, w * 0.4, 430, 74, 0, [0.3]);
      island(far, w * 0.93, 300, 88, 0, [-0.5]);
      island(far, w * 0.55, 300, 46, 0, []);
      grain(far, R, 0, 0, w, 700, 700, ["#fff0d0", "#50406a"], 3);
      halo(glow, w * 0.7, 430, 260, "#402408");
      island(mid, w * 0.7, 480, 218, 1, [-0.62, 0.5]);
      island(mid, w * 0.46, 690, 96, 1, [0.35]);
      island(mid, w * 0.955, 690, 120, 1, [-0.4]);
      grain(mid, R, 0, 0, w, 1000, 2000, ["#fff0d0", "#402a50", "#ffc070"], 4);

      // Sprite sheet: two airships under sail.
      const ship = (x, y, s, hull, sail) => {
        const g = sprites;
        g.save();
        g.translate(x, y);
        g.scale(s, s);
        g.beginPath();
        g.moveTo(-86, 22);
        g.quadraticCurveTo(-70, 66, -20, 66);
        g.lineTo(44, 64);
        g.quadraticCurveTo(84, 54, 104, 8);
        g.quadraticCurveTo(60, 30, -58, 26);
        g.lineTo(-62, 8);
        g.lineTo(-90, 6);
        g.closePath();
        g.fillStyle = ramp(g, 0, 10, 0, 66, hull, "#3c2030");
        g.fill();
        for (const q of [34, 44, 54]) line(g, [[-74 + (q - 34) * 0.8, q], [84 - (q - 34) * 1.4, q - 3]], "#ffd08a66", 1.5);
        for (let i = 0; i < 6; i++) disc(g, -48 + i * 22, 38, 3.4, 3.4, "#ffe2a0");
        for (const [mx, mh] of [[-34, 118], [22, 134], [64, 84]]) line(g, [[mx, 28], [mx, 28 - mh]], "#5a3828", 4);
        const cloth = (mx, top, wid, high) => {
          g.beginPath();
          g.moveTo(mx - wid * 0.38, top);
          g.quadraticCurveTo(mx + wid * 0.2, top + 5, mx + wid * 0.5, top);
          g.quadraticCurveTo(mx + wid * 1.02, top + high * 0.5, mx + wid * 0.52, top + high);
          g.quadraticCurveTo(mx, top + high * 0.9, mx - wid * 0.4, top + high);
          g.quadraticCurveTo(mx - wid * 0.02, top + high * 0.5, mx - wid * 0.38, top);
          g.fillStyle = ramp(g, mx - wid * 0.4, 0, mx + wid * 0.8, 0, mix(sail, "#6a4060", 0.4), sail, "#fff6e0");
          g.fill();
          line(g, [[mx + wid * 0.05, top + 3], [mx + wid * 0.3, top + high * 0.5], [mx + wid * 0.06, top + high - 3]], "#b0806044", 1.5);
        };
        cloth(-34, -84, 44, 42);
        cloth(-34, -38, 54, 46);
        cloth(22, -100, 46, 46);
        cloth(22, -50, 60, 58);
        cloth(64, -48, 34, 46);
        poly(g, [[104, 6], [70, -50], [82, 6]], sail);
        poly(g, [[22, -106], [46, -99], [22, -92]], "#e0604a");
        // Fins that keep it in the air.
        poly(g, [[-70, 30], [-130, 2], [-118, 34], [-128, 58], [-60, 46]], ramp(g, -130, 0, -60, 0, "#ffcf80", "#b06a50"));
        g.restore();
      };
      ship(160, 140, 0.95, "#a8603c", "#ffe0b0");
      ship(480, 140, 0.95, "#6a5a88", "#ffb8a0");
    },
  },
};
