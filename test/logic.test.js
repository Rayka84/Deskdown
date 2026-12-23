import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Platforms, linkNeighbours, gridOrigin } from "../renderer/platforms.js";
import { light } from "../renderer/clock.js";
import { sceneAt } from "../ui/rotation.js";

const icon = (id, x, y) => ({ id, x, y, w: 48, h: 48 });
const set = (icons) => ({ icons, cellW: 76, cellH: 100, scale: 1 });
const settle = (p) => { for (let i = 0; i < 200 && p.step(1 / 30); i++); };

test("scene ids and order match the Rust core", async () => {
  const rs = await readFile("core/src/settings.rs", "utf8"), js = await readFile("scenes/index.js", "utf8");
  const a = [...rs.matchAll(/^ {4}\("(\w+)", "/gm)].map((m) => m[1]);
  const b = js.match(/SCENES = \[(.*)\]/)[1].split(", ");
  assert.equal(a.length, 12);
  assert.deepEqual(a, b);
});
test("only icons side by side on the grid share a platform", () => {
  const l = linkNeighbours([icon("a", 14, 4), icon("b", 90, 4), icon("c", 14, 104), icon("d", 242, 4)], 76, 100);
  assert.deepEqual([l.get("a").l, l.get("a").r, l.get("b").l, l.get("b").r], [0, 1, 1, 0]);
  assert.deepEqual([l.get("c").r, l.get("d").l], [0, 0]);
});
test("a moved icon's platform glides instead of jumping, then arrives", () => {
  const p = new Platforms();
  p.set(set([icon("a", 14, 4)]), 1);
  settle(p);
  p.set(set([icon("a", 814, 4)]), 1);
  let last = p.data[0], biggest = 0;
  for (let i = 0; i < 200 && p.step(1 / 30); i++) { biggest = Math.max(biggest, Math.abs(p.data[0] - last)); last = p.data[0]; }
  assert.ok(biggest < 200, `largest step ${biggest}`);
  assert.equal(p.data[0], 838);
});
test("a deleted icon's platform fades and is removed", () => {
  const p = new Platforms();
  p.set(set([icon("a", 14, 4), icon("b", 90, 4)]), 1);
  settle(p);
  p.set(set([icon("a", 14, 4)]), 1);
  p.step(1 / 30);
  assert.equal(p.count, 2);
  settle(p);
  p.moving = true; p.step(1 / 30);
  assert.equal(p.count, 1);
});
test("scaling: a 150 % display keeps platforms under the icons", () => {
  const p = new Platforms();
  p.set({ icons: [{ id: "a", x: 21, y: 6, w: 72, h: 72 }], cellW: 114, cellH: 150, scale: 1.5 }, 0.5);
  settle(p);
  assert.deepEqual([...p.data.slice(0, 3)], [28.5, 39, 28.5]);
});
test("grid origin ignores a few icons placed off the grid", () => {
  const o = gridOrigin([38, 114, 190, 266, 342, 60], 76);
  assert.ok(Math.abs(((o + 76) % 76) - 38) < 6, `origin ${o}`);
});
test("day and night follow the clock", () => {
  const s = { mode: "auto", sunrise: 6.5, sunset: 18 };
  assert.ok(light(s, 12).night < 0.01 && light(s, 0).night > 0.99);
  assert.ok(light(s, 18).dusk > 0.8 && light(s, 13).dusk < 0.01);
  assert.equal(light({ mode: "night" }, 12).night, 1);
});
test("scene rotation starts at the chosen scene and wraps", () => {
  const ids = ["a", "b", "c"], min = 60000;
  assert.equal(sceneAt(ids, "b", 0, 0, 1e12), "b");
  assert.equal(sceneAt(ids, "b", 15, 0, 14 * min), "b");
  assert.equal(sceneAt(ids, "b", 15, 0, 15 * min), "c");
  assert.equal(sceneAt(ids, "b", 15, 0, 30 * min), "a");
});
