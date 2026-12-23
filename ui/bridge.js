// Talks to the Rust core. In an ordinary browser it keeps settings in localStorage instead,
// so the settings page can be developed without Windows.
const T = window.__TAURI__;
export const native = !!T;
export const DEFAULTS = {
  scene: "lava", perMonitor: {}, mode: "auto", sunrise: 6.5, sunset: 18, intensity: 0.8, fps: 30, quality: 0.75, rotateMinutes: 0,
  interactive: true, autostart: false, pauseFullscreen: true, pauseMaximized: true, battery: "slow", debug: false, paused: false,
};
const KEY = "deskdown";
const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };

export const boot = () => T ? T.core.invoke("boot") : Promise.resolve({ settings: { ...DEFAULTS, ...stored() }, device: "", displays: ["\\\\.\\DISPLAY1", "\\\\.\\DISPLAY2"], icons: null, runState: null });
export const save = (settings) => {
  if (T) return T.core.invoke("save_settings", { settings });
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage blocked: settings last until reload */ }
  return Promise.resolve();
};
/** Only events addressed to this window or to everybody. */
export const on = (name, fn) => T ? T.webviewWindow.getCurrentWebviewWindow().listen(name, (e) => fn(e.payload)) : Promise.resolve(() => {});
