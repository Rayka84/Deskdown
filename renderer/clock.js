// Time of day to light.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** @returns {{night:number, dusk:number}} for a local hour 0..24 */
export function light({ mode, sunrise = 6.5, sunset = 18 }, hour) {
  if (mode === "day") return { night: 0, dusk: 0 };
  if (mode === "night") return { night: 1, dusk: 0 };
  const day = smooth(sunrise - 0.7, sunrise + 0.7, hour) * (1 - smooth(sunset - 0.5, sunset + 1, hour));
  const near = (h) => Math.exp(-(((hour - h) / 0.75) ** 2));
  return { night: 1 - day, dusk: Math.min(1, near(sunrise + 0.3) + near(sunset - 0.2)) };
}
export const hourNow = (d = new Date()) => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
