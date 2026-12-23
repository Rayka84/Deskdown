import { Engine } from "../renderer/engine.js";
import { SCENES, byId } from "../scenes/index.js";
import { boot, save, on } from "./bridge.js";
import { el, fa, clockText, segmented, gallery } from "./dom.js";
import { THUMBS } from "./thumbs.js";
import { LAYOUT } from "./demo-icons.js";

const $ = (q) => document.querySelector(q);
const { settings: initial, displays } = await boot();
let s = initial, target = "", timer;
const syncs = [];

function change(patch) {
  s = { ...s, ...patch };
  show();
  // Sliders fire on every pixel; the file is written once they rest.
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try { await save(s); $("#error").textContent = ""; } catch (e) { $("#error").textContent = `تنظیمات ذخیره نشد: ${e}`; }
  }, 120);
}

// Live preview at a small, cheap size.
let engine;
try { engine = new Engine($("#preview canvas"), { onError: console.error }); } catch { $("#preview span").textContent = "این دستگاه WebGL2 ندارد و پس‌زمینه اجرا نمی‌شود."; }
function placeIcons() {
  const { clientWidth: width, clientHeight: height } = $("#preview");
  const k = height / 640;
  engine?.setIcons({ width, height, scale: k, cellW: 76 * k, cellH: 100 * k, icons: LAYOUT.map(([c, r], i) => ({ id: "p" + i, x: (18 + c * 76) * k, y: (8 + r * 100) * k, w: 48 * k, h: 48 * k })) });
}
placeIcons();
addEventListener("resize", placeIcons);
document.addEventListener("visibilitychange", () => engine?.setPaused(document.hidden));

const current = () => s.perMonitor[target] ?? s.scene;
const cards = gallery(SCENES, THUMBS, (scene) => {
  if (target) change({ perMonitor: { ...s.perMonitor, [target]: scene.id } });
  else change({ scene: scene.id, perMonitor: {} });
});
$(".grid").append(...cards.cards);
if (displays.length > 1) $("#target").append(segmented("نمایشگر", [["", "همهٔ نمایشگرها"], ...displays.map((d, i) => [d, `نمایشگر ${fa(i + 1)}`])], "", (d) => { target = d; show(); }));

function show() {
  const scene = byId(current());
  $("#preview b").textContent = scene.name;
  $("#preview p span").textContent = scene.note;
  cards.select(scene.id);
  engine?.setSettings({ ...s, fps: 30, quality: 1 });
  engine?.setScene(scene);
  syncs.forEach((f) => f());
}

const side = $("aside");
const heading = (t) => side.append(el("h2", {}, t));
const range = (key, label, min, max, step, text) => {
  const out = el("output"), input = el("input", { type: "range", min, max, step, oninput: () => change({ [key]: +input.value }) });
  const row = el("div", { className: "row" }, el("label", {}, label, out), input);
  input.setAttribute("aria-label", label);
  syncs.push(() => { input.value = s[key]; out.textContent = text(s[key]); });
  side.append(row);
  return row;
};
const choice = (key, label, options) => {
  const seg = segmented(label, options, s[key], (v) => change({ [key]: v }));
  syncs.push(() => seg.set(s[key]));
  side.append(el("div", { className: "row" }, el("div", { className: "t" }, label), seg));
};
const toggle = (key, label, hint) => {
  const input = el("input", { type: "checkbox", role: "switch", onchange: () => change({ [key]: input.checked }) });
  syncs.push(() => { input.checked = s[key]; });
  side.append(el("label", { className: "sw" }, el("span", {}, label, hint ? el("small", {}, hint) : null), input));
};

const percent = (v) => fa(Math.round(v * 100)) + "٪";
heading("زمان");
choice("mode", "نور صحنه", [["auto", "ساعت ویندوز"], ["day", "روز"], ["night", "شب"]]);
const sun = [range("sunrise", "طلوع", 3, 11, 0.25, clockText), range("sunset", "غروب", 13, 23, 0.25, clockText)];
syncs.push(() => sun.forEach((r) => { r.hidden = s.mode !== "auto"; }));
{
  const sel = el("select", { "aria-label": "تعویض خودکار محیط", onchange: () => change({ rotateMinutes: +sel.value }) },
    ...[[0, "خاموش"], [15, "هر ۱۵ دقیقه"], [60, "هر ساعت"], [180, "هر ۳ ساعت"], [1440, "هر روز"]].map(([v, t]) => el("option", { value: v }, t)));
  syncs.push(() => { sel.value = s.rotateMinutes; });
  side.append(el("div", { className: "row" }, el("div", { className: "t" }, "تعویض خودکار محیط"), sel));
}
heading("حرکت و کیفیت");
range("intensity", "شدت افکت‌ها", 0, 1, 0.05, percent);
range("quality", "وضوح پس‌زمینه", 0.35, 1, 0.05, percent);
choice("fps", "فریم در ثانیه", [[15, "۱۵"], [24, "۲۴"], [30, "۳۰"], [60, "۶۰"]]);
toggle("interactive", "واکنش به ماوس");
heading("توقف خودکار");
toggle("paused", "توقف حرکت", "تصویر می‌ماند و مصرف به صفر نزدیک می‌شود");
toggle("pauseFullscreen", "هنگام برنامهٔ تمام‌صفحه");
toggle("pauseMaximized", "وقتی پنجره‌ای میزکار را می‌پوشاند");
choice("battery", "روی باتری", [["pause", "توقف"], ["slow", "آهسته"], ["ignore", "عادی"]]);
heading("برنامه");
toggle("autostart", "اجرا با روشن شدن ویندوز");
toggle("debug", "نمایش جای آیکون‌ها", "کادر آیکون‌ها را می‌کشد تا دقت تشخیص را ببینید");

on("settings", (next) => { s = next; show(); });
show();
