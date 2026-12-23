// The adaptive part: turns raw icon positions into smoothly moving platform cells.
// Pure logic without GL, so it can be tested on its own.

/**
 * @typedef {{id:string,x:number,y:number,w:number,h:number}} Icon  icon picture, display px
 * @typedef {{icons:Icon[], cellW:number, cellH:number, scale:number}} IconSet
 */

export const MAX_ICONS = 512;
const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10007) / 10007;
};

/** Which icons stand next to each other, close enough to share one platform? */
export function linkNeighbours(icons, cellW, cellH) {
  const links = new Map(icons.map((i) => [i.id, { l: 0, r: 0, half: cellW / 2 }]));
  const rows = [...icons].sort((a, b) => a.y - b.y || a.x - b.x);
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i];
    let best = null;
    for (const b of rows) {
      if (b === a || Math.abs(b.y - a.y) > cellH * 0.12) continue;
      const dx = b.x - a.x;
      if (dx > cellW * 0.5 && dx < cellW * 1.35 && (!best || dx < best.x - a.x)) best = b;
    }
    if (!best) continue;
    // Joined platforms meet exactly half way, so only join when the grid is regular.
    if (Math.abs(best.x - a.x - cellW) > 2) continue;
    links.get(a.id).r = 1;
    links.get(best.id).l = 1;
  }
  return links;
}

/** Dominant grid origin: the phase most icons agree on. */
export function gridOrigin(values, pitch) {
  if (!values.length || !pitch) return 0;
  let sx = 0, sy = 0;
  for (const v of values) {
    const a = (v / pitch) * 2 * Math.PI;
    sx += Math.cos(a);
    sy += Math.sin(a);
  }
  return (Math.atan2(sy, sx) / (2 * Math.PI)) * pitch;
}

export class Platforms {
  cells = new Map();
  grid = null;
  moving = false;
  /** aCell + aLink per icon, ready for the GPU. */
  data = new Float32Array(MAX_ICONS * 8);
  count = 0;
  constructor() {
    this.set({ icons: [], cellW: 76, cellH: 100, scale: 1 }, 1);
  }

  /** @param {IconSet} set @param {number} k display px -> canvas px */
  set(set, k) {
    const scale = set.scale || 1;
    // Some layouts report a zero spacing; fall back to the Windows default grid.
    const cellW = (set.cellW > 8 ? set.cellW : 76 * scale) * k;
    const cellH = (set.cellH > 8 ? set.cellH : 100 * scale) * k;
    const icons = set.icons.slice(0, MAX_ICONS).map((i) => ({ id: i.id, x: i.x * k, y: i.y * k, w: i.w * k, h: i.h * k }));
    const links = linkNeighbours(icons, cellW, cellH);
    this.unit = scale * k;
    const seen = new Set();
    for (const i of icons) {
      seen.add(i.id);
      const link = links.get(i.id);
      const goal = [i.x + i.w / 2, i.y + i.h, cellW / 2, i.h, link.l, link.r, 1];
      const old = this.cells.get(i.id);
      if (old) old.goal = goal;
      // New platforms rise from slightly below.
      else this.cells.set(i.id, { goal, now: [goal[0], goal[1] + 26 * this.unit, goal[2], goal[3], goal[4], goal[5], 0], seed: hash(i.id) });
    }
    for (const [id, c] of this.cells) if (!seen.has(id)) { c.goal = [...c.now]; c.goal[1] += 26 * this.unit; c.goal[6] = 0; }
    const ref = icons.length ? icons : [{ x: cellW / 2, y: 0, w: 0, h: cellH / 2 }];
    const goal = [gridOrigin(ref.map((i) => i.x + i.w / 2), cellW), gridOrigin(ref.map((i) => i.y + i.h), cellH), cellW, cellH];
    this.gridGoal = goal;
    this.grid ??= [...goal];
    this.moving = true;
  }

  /** Move everything toward its goal. Frame-rate independent. Returns true while something moves. */
  step(dt) {
    if (!this.moving) return false;
    const f = 1 - Math.exp(-dt * 6);
    let left = 0;
    const ease = (now, goal, f) => goal.forEach((g, j) => {
      const d = g - now[j];
      if (Math.abs(d) < (j < 4 ? 0.05 : 0.004)) now[j] = g;
      else { now[j] += d * f; left++; }
    });
    let n = 0;
    for (const [id, c] of this.cells) {
      ease(c.now, c.goal, f);
      if (c.goal[6] === 0 && c.now[6] === 0) { this.cells.delete(id); continue; }
      if (n < MAX_ICONS) this.data.set([...c.now, c.seed], n++ * 8);
    }
    ease(this.grid, this.gridGoal, f);
    this.count = n;
    this.moving = left > 0;
    return true;
  }
}
