// Test page: renders one still frame of any scene. Driven by tools/shoot.py.
import { Engine } from "../renderer/engine.js";
import { byId, SCENES } from "../scenes/index.js";
import { DEMO, LAYOUT } from "./demo-icons.js";
const c = document.querySelector("canvas");
window.errors = [];
window.allScenes = SCENES.map((s) => s.id);
window.engine = new Engine(c, { onError: (e) => errors.push(String(e.message ?? e)) });
cancelAnimationFrame(engine.raf);
const cellW = 76, cellH = 100;
window.iconSet = { width: innerWidth, height: innerHeight, scale: 1, cellW, cellH, icons: DEMO.map(([name], i) => ({ id: name, x: 14 + LAYOUT[i][0] * cellW, y: 4 + LAYOUT[i][1] * cellH, w: 48, h: 48 })) };
window.shot = (id, night, at, icons = true) => {
  engine.setSettings({ mode: night ? "night" : "day", quality: window.QUALITY ?? 0.75, intensity: 0.8 });
  engine.setIcons(icons ? iconSet : { ...iconSet, icons: [] });
  engine.light = null;
  if (engine.scene?.scene.id !== id) { engine.startScene(byId(id)); engine.swapWhenReady(); engine.dissolve = null; }
  if (errors.length) return;
  engine.scene.time = at;
  for (let i = 0; i < 40; i++) engine.platforms.step(0.1);
  engine.maskDirty = true;
  engine.platforms.moving = true;
  engine.draw(0.02);
  const gl = engine.gl, [W, H] = engine.canvasSize, px = new Uint8Array(W * H * 4);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  return px;
};
const layer = document.querySelector("#icons");
DEMO.forEach(([name, svg], i) => {
  const d = document.createElement("div");
  const { x, y } = iconSet.icons[i];
  d.style.cssText = `left:${x - 14}px;top:${y}px`;
  d.innerHTML = svg + `<span>${name}</span>`;
  layer.append(d);
});
