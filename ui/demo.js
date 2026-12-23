// The wallpaper with a pretend desktop on top: runs in any browser, needs no Windows.
import { Engine } from "../renderer/engine.js";
import { hourNow } from "../renderer/clock.js";
import { SCENES, byId } from "../scenes/index.js";
import { DEMO, LAYOUT } from "./demo-icons.js";
import { THUMBS } from "./thumbs.js";
import { el, fa, clockText, gallery } from "./dom.js";

const $ = (q) => document.querySelector(q);
const CW = 76, CH = 100, PAD = 4;
let engine;
try { engine = new Engine($("canvas"), { onError: console.error }); } catch {
  document.body.append(el("p", { id: "fail" }, "مرورگر شما WebGL2 ندارد یا شتاب گرافیکی آن خاموش است."));
  throw new Error("no WebGL2");
}
engine.setSettings({ fps: 60, quality: 0.75 });

// Icons live on a grid like on Windows; cells[i] = [column, row].
const area = () => [Math.max(1, Math.floor(innerWidth / CW)), Math.max(1, Math.floor((innerHeight - ($("#panel").classList.contains("off") ? 48 : $("#panel").offsetHeight + 12)) / CH))];
let cells = [];
const nodes = DEMO.map(([name, svg], i) => {
  const b = el("button", { type: "button", className: "icon" });
  b.innerHTML = svg;
  b.append(el("span", {}, name));
  b.onpointerdown = (e) => {
    const x0 = e.clientX - b.offsetLeft, y0 = e.clientY - b.offsetTop;
    b.setPointerCapture(e.pointerId);
    b.classList.add("drag");
    b.onpointermove = (m) => { b.style.left = m.clientX - x0 + "px"; b.style.top = m.clientY - y0 + "px"; };
    b.onpointerup = b.onpointercancel = () => {
      b.onpointermove = b.onpointerup = b.onpointercancel = null;
      b.classList.remove("drag");
      cells[i] = null;
      cells[i] = nearestFree([Math.round(b.offsetLeft / CW), Math.round((b.offsetTop - PAD) / CH)]);
      place();
    };
  };
  $("#desk").append(b);
  return b;
});
function nearestFree([c, r]) {
  const [cols, rows] = area(), used = new Set(cells.filter(Boolean).map(String));
  let best = [0, 0], d = Infinity;
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
    const e = (x - c) ** 2 + (y - r) ** 2;
    if (e < d && !used.has(`${x},${y}`)) { d = e; best = [x, y]; }
  }
  return best;
}
function arrange(wanted) {
  cells = [];
  wanted.forEach((w, i) => { cells[i] = nearestFree(w); });
  place();
}
function place() {
  cells.forEach(([c, r], i) => { nodes[i].style.left = c * CW + "px"; nodes[i].style.top = PAD + r * CH + "px"; });
  engine.setIcons({ width: innerWidth, height: innerHeight, scale: 1, cellW: CW, cellH: CH, icons: cells.map(([c, r], i) => ({ id: String(i), x: c * CW + 14, y: PAD + r * CH, w: 48, h: 48 })) });
}

addEventListener("pointermove", (e) => engine.cursor(e.clientX / innerWidth, e.clientY / innerHeight, false));
$("#desk").addEventListener("pointerdown", (e) => { if (e.target.id === "desk") engine.cursor(e.clientX / innerWidth, e.clientY / innerHeight, true); });

const cards = gallery(SCENES, THUMBS, (s) => pick(s.id));
$("#strip").append(...cards.cards);
function pick(id) {
  engine.setScene(byId(id));
  cards.select(id);
  document.title = `${byId(id).name} | Deskdown`;
  try { history.replaceState(null, "", "#" + id); } catch { /* sandboxed frame */ }
}

const timeOut = el("output"), time = el("input", { type: "range", min: 0, max: 24, step: 0.05, oninput: () => setHour(+time.value) });
const live = el("button", { type: "button", onclick: () => setHour(null) }, "ساعت الان");
function setHour(h) {
  engine.hour = h;
  const v = h ?? hourNow();
  time.value = v;
  timeOut.textContent = clockText(v);
  live.setAttribute("aria-pressed", h == null);
}
const fxOut = el("output"), fx = el("input", { type: "range", min: 0, max: 1, step: 0.05, value: 0.8, oninput: () => { engine.setSettings({ intensity: +fx.value }); fxOut.textContent = fa(Math.round(fx.value * 100)) + "٪"; } });
const grid = el("button", { type: "button", "aria-pressed": false, onclick: () => { const d = !engine.settings.debug; engine.setSettings({ debug: d }); grid.setAttribute("aria-pressed", d); } }, "جای آیکون‌ها");
const panel = (open) => { $("#panel").classList.toggle("off", !open); $("#open").hidden = open; (open ? $("#hide") : $("#open")).focus({ preventScroll: true }); };
$("#tools").append(
  el("label", {}, "زمان", time, timeOut), live, el("label", {}, "افکت‌ها", fx, fxOut),
  el("div", { className: "push" },
    el("button", { type: "button", onclick: () => arrange(nodes.map(() => [Math.random() * area()[0], Math.random() * area()[1]].map(Math.floor))) }, "پخش کردن آیکون‌ها"),
    el("button", { type: "button", onclick: () => arrange(LAYOUT) }, "چیدن از نو"), grid,
    el("button", { type: "button", id: "hide", onclick: () => panel(false) }, "پنهان کردن پنل")));
$("#open").onclick = () => panel(true);

fx.oninput();
setHour(null);
setInterval(() => engine.hour == null && setHour(null), 20000);
arrange(LAYOUT);
addEventListener("resize", () => arrange(cells));
document.addEventListener("visibilitychange", () => engine.setPaused(document.hidden));
const wanted = location.hash.slice(1);
pick(SCENES.some((s) => s.id === wanted) ? wanted : "mahallat");
// Weak graphics chip: give up resolution before smoothness.
setInterval(() => { if (!document.hidden && engine.stats.fps && engine.stats.fps < 22 && engine.settings.quality > 0.4) engine.setSettings({ quality: engine.settings.quality - 0.15 }); }, 4000);
