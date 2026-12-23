// One of these runs per display, underneath the desktop icons.
import { Engine } from "../renderer/engine.js";
import { SCENES, byId } from "../scenes/index.js";
import { boot, on } from "./bridge.js";
import { sceneAt } from "./rotation.js";

const SLOW_FPS = 15;
const IDS = SCENES.map((s) => s.id);
addEventListener("contextmenu", (e) => e.preventDefault());

const engine = new Engine(document.querySelector("canvas"), { onError: (e) => console.error(e) });
let settings, device = "", run = { paused: false, slow: false }, chosen, since = Date.now();

function apply() {
  if (!settings) return;
  const want = settings.perMonitor?.[device] ?? settings.scene;
  if (want !== chosen) { chosen = want; since = Date.now(); }
  engine.setSettings({ ...settings, fps: run.slow ? Math.min(SLOW_FPS, settings.fps) : settings.fps });
  engine.setPaused(!!run.paused);
  engine.setScene(byId(sceneAt(IDS, chosen, settings.rotateMinutes, since, Date.now())));
}
// Listen first, ask for the current state second: nothing can get lost in between.
await Promise.all([
  on("settings", (s) => { settings = s; apply(); }),
  on("run-state", (r) => { run = r; apply(); }),
  on("icons", (i) => engine.setIcons(i)),
  on("cursor", ([u, v, clicked]) => settings?.interactive && engine.cursor(u, v, clicked)),
]);
const first = await boot();
device = first.device;
settings ??= first.settings;
if (first.runState) run = first.runState;
if (first.icons && !engine.icons) engine.setIcons(first.icons);
apply();
setInterval(() => { if (settings.rotateMinutes && !run.paused) apply(); }, 5000);
