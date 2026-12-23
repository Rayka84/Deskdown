// The render loop. Knows nothing about Windows or about any particular scene.
import * as pass from "./passes.js";
import { Platforms, MAX_ICONS } from "./platforms.js";
import { light, hourNow } from "./clock.js";
import { paintArt } from "./paint.js";

const ART = ["uArt0", "uArt1", "uArt2", "uGlow", "uSprites"];
// Restart a scene's clock (with a dissolve) before float precision becomes visible.
const RESEED_AFTER = 3 * 3600;
const DISSOLVE = 1.6;

const lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));

export class Engine {
  settings = { mode: "auto", sunrise: 6.5, sunset: 18, intensity: 0.8, fps: 30, quality: 0.75, debug: false };
  platforms = new Platforms();
  icons = null;
  stats = { fps: 0, ms: 0 };
  /** Overrides the clock; used by the demo's time slider and by tests. */
  hour = null;

  constructor(canvas, { onError = console.error } = {}) {
    this.canvas = canvas;
    this.onError = onError;
    this.mouse = [0, 0];
    this.mouseGoal = [0, 0];
    this.click = [0.5, 0.5, 99];
    this.paused = false;
    this.awakeUntil = 0;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power", preserveDrawingBuffer: !!window.LAB });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener("webglcontextrestored", () => { this.lost = false; this.init(); this.canvasSize = null; this.resize(); this.setScene(this.wanted, true); });
    this.init();
    this.resize();
    this.frame = this.frame.bind(this);
    this.raf = requestAnimationFrame(this.frame);
  }

  init() {
    const gl = this.gl;
    this.hdr = !!gl.getExtension("EXT_color_buffer_float");
    this.parallel = gl.getExtension("KHR_parallel_shader_compile");
    this.scene = null;
    this.pending = null;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.cellBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.cellBuf);
    gl.bufferData(gl.ARRAY_BUFFER, MAX_ICONS * 32, gl.DYNAMIC_DRAW);
    for (const i of [0, 1]) {
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    this.emptyVao = gl.createVertexArray();
    this.iconTex = this.texture(gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, MAX_ICONS, 1);
    this.maskTex = this.texture(gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG8, 320, 180);
    this.maskFbo = this.target(this.maskTex);
    this.compositeP = this.finish(this.program(pass.fullscreenVS, pass.compositeFS));
    this.dissolveP = this.finish(this.program(pass.fullscreenVS, pass.dissolveFS));
    this.maskP = this.finish(this.program(pass.maskVS, pass.maskFS));
    this.debugP = this.finish(this.program(pass.platformVS, pass.debugFS));
    this.back = null;
    this.maskDirty = true;
  }

  texture(filter) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  target(tex) {
    const gl = this.gl, f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return f;
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    p.parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      return s;
    });
    gl.linkProgram(p);
    return p;
  }
  finish(p) {
    const gl = this.gl;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = p.parts.map((s) => gl.getShaderInfoLog(s)).join("\n") + gl.getProgramInfoLog(p);
      throw new Error("shader: " + log);
    }
    p.parts.forEach((s) => gl.deleteShader(s));
    p.u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const { name, type } = gl.getActiveUniform(p, i);
      p.u[name.replace("[0]", "")] = { at: gl.getUniformLocation(p, name), type };
    }
    return p;
  }

  resize() {
    const c = this.canvas, dpr = this.pixelRatio ?? devicePixelRatio;
    const w = Math.max(2, Math.round(c.clientWidth * dpr)), h = Math.max(2, Math.round(c.clientHeight * dpr));
    if (this.canvasSize?.[0] === w && this.canvasSize?.[1] === h) return;
    this.canvasSize = [w, h];
    c.width = w;
    c.height = h;
    this.makeBack();
    if (this.icons) this.setIcons(this.icons);
    if (this.scene) {
      clearTimeout(this.repaint);
      this.repaint = setTimeout(() => this.scene && this.uploadArt(this.scene), 200);
    }
  }
  makeBack() {
    const gl = this.gl, [w, h] = this.canvasSize, q = this.settings.quality;
    if (this.back) { gl.deleteTexture(this.back.tex); gl.deleteFramebuffer(this.back.fbo); }
    const size = [Math.max(2, Math.round(w * q)), Math.max(2, Math.round(h * q))];
    const tex = this.texture(gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(...size))) + 1, this.hdr ? gl.R11F_G11F_B10F : gl.RGBA8, ...size);
    this.back = { tex, fbo: this.target(tex), size };
  }

  setSettings(s) {
    const q = this.settings.quality;
    Object.assign(this.settings, s);
    if (this.settings.quality !== q) this.makeBack();
    this.wake();
  }
  /** @param set icons in px of a display that is `set.width` px wide */
  setIcons(set) {
    this.icons = set;
    const k = set.width ? this.canvasSize[0] / set.width : 1;
    this.platforms.set(set, k);
    this.wake();
  }
  cursor(u, v, clicked) {
    this.mouseGoal = [u * 2 - 1, 1 - v * 2];
    if (clicked) this.click = [u, 1 - v, 0];
  }

  /** Switch scene. The old one keeps running until the new one has compiled. */
  setScene(scene, now = false) {
    if (!scene || (!now && scene === this.wanted)) return;
    this.wanted = scene;
    this.startScene(scene);
    this.wake();
  }
  startScene(scene) {
    try {
      this.pending = {
        scene,
        back: this.program(pass.fullscreenVS, pass.backgroundFS(scene.background)),
        plat: this.program(pass.platformVS, pass.platformFS(scene.platform.glsl)),
        dust: this.program(pass.particleVS(scene.particles.glsl), pass.particleFS(scene.particles.glsl)),
        day: scene.palette.day.map(lin).flat(),
        night: scene.palette.night.map(lin).flat(),
      };
    } catch (e) { this.onError(e); }
  }
  swapWhenReady() {
    const gl = this.gl, n = this.pending;
    if (!n) return;
    if (this.parallel && ![n.back, n.plat, n.dust].every((p) => gl.getProgramParameter(p, this.parallel.COMPLETION_STATUS_KHR))) return;
    this.pending = null;
    try {
      for (const k of ["back", "plat", "dust"]) this.finish(n[k]);
    } catch (e) { this.onError(new Error(`${n.scene.id}: ${e.message}`)); return; }
    if (this.scene) this.snapshot();
    this.dropScene();
    n.seed = Math.random();
    n.time = 200 + Math.random() * 800;
    n.age = 0;
    this.scene = n;
    this.uploadArt(n);
  }
  snapshot() {
    const gl = this.gl;
    this.draw(0);
    if (this.old) gl.deleteTexture(this.old);
    this.old = this.texture(gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, ...this.canvasSize, 0);
    this.dissolve = 0;
  }
  dropScene() {
    const s = this.scene, gl = this.gl;
    if (!s) return;
    for (const p of [s.back, s.plat, s.dust]) gl.deleteProgram(p);
    s.art?.forEach((t) => gl.deleteTexture(t));
    this.scene = null;
  }
  uploadArt(s) {
    const gl = this.gl, [w, h] = this.canvasSize;
    s.art?.forEach((t) => gl.deleteTexture(t));
    const { canvases, spots } = paintArt(s.scene, w / h, Math.min(h, 1440), s.seed);
    s.spots = spots;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    s.art = canvases.map((c, i) => {
      const t = this.texture(gl.LINEAR);
      if (!c) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1);
      else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
        c.width = c.height = 0; // free the 2D backing store right away
      }
      return t;
    });
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }

  setPaused(p) {
    this.paused = p;
    if (!p) this.wake();
  }
  /** While paused, a change still gets a few seconds of frames so it becomes visible. */
  wake() {
    this.awakeUntil = performance.now() + 3000;
    if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.frame); }
  }
  frame(now) {
    this.raf = 0;
    // A paused wallpaper costs nothing: the loop itself stops, the last frame stays.
    if (this.paused && this.scene && !this.pending && this.dissolve == null && now > this.awakeUntil) return;
    this.raf = requestAnimationFrame(this.frame);
    if (this.lost) return;
    const min = 1000 / this.settings.fps;
    if (this.last && now - this.last < min - 2) return;
    const dt = Math.min(0.1, this.last ? (now - this.last) / 1000 : 0.016);
    this.last = now;
    this.resize();
    this.swapWhenReady();
    if (!this.scene) return;
    this.draw(dt);
    this.stats.fps += ((dt ? 1 / dt : 0) - this.stats.fps) * 0.05;
  }

  use(p, extra = {}) {
    const gl = this.gl, s = this.scene;
    gl.useProgram(p);
    const v = { ...this.shared, ...extra };
    let unit = 0;
    for (const [name, { at, type }] of Object.entries(p.u)) {
      const x = v[name];
      if (type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, x ?? s?.art?.[ART.indexOf(name)] ?? null);
        gl.uniform1i(at, unit++);
      } else if (x === undefined) continue;
      else if (type === gl.FLOAT) gl.uniform1f(at, x);
      else if (type === gl.INT) gl.uniform1i(at, x);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, x);
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, x);
      else gl.uniform4fv(at, x);
    }
    gl.activeTexture(gl.TEXTURE0);
  }

  draw(dt) {
    const gl = this.gl, s = this.scene, [W, H] = this.canvasSize, set = this.settings;
    s.time += dt;
    s.age += dt;
    if (s.age > RESEED_AFTER && !this.pending) { s.age = 0; this.startScene(s.scene); }
    this.click[2] += dt;
    for (const i of [0, 1]) this.mouse[i] += (this.mouseGoal[i] - this.mouse[i]) * (1 - Math.exp(-dt * 3.5));

    const goal = light(set, this.hour ?? hourNow());
    this.light ??= { ...goal };
    const f = 1 - Math.exp(-dt * 1.4);
    for (const k of ["night", "dusk"]) this.light[k] += (goal[k] - this.light[k]) * f;

    const P = this.platforms;
    if (P.step(dt)) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.cellBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, P.data, 0, P.count * 8);
      const row = new Float32Array(MAX_ICONS * 4);
      for (let i = 0; i < P.count; i++) row.set(P.data.subarray(i * 8, i * 8 + 4), i * 4);
      gl.bindTexture(gl.TEXTURE_2D, this.iconTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MAX_ICONS, 1, gl.RGBA, gl.FLOAT, row);
      this.maskDirty = true;
    }
    const g = P.grid;
    this.shared = {
      uAspect: W / H, uTime: s.time, uSeed: s.seed, uNight: this.light.night, uDusk: this.light.dusk, uFx: set.intensity,
      uPal: s.day.map((d, i) => d + (s.night[i] - d) * this.light.night),
      uMouse: this.mouse, uClick: [...this.click, 0], uMask: this.maskTex, uSpots: s.spots,
      uGrid: [g[0] / W, 1 - g[1] / H, g[2] / W, g[3] / H],
      uCanvas: [W, H], uUnit: P.unit, uBack: this.back.tex, uRes: [W, H],
    };

    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    if (this.maskDirty) {
      this.maskDirty = false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.maskFbo);
      gl.viewport(0, 0, 320, 180);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      this.use(this.maskP);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.count);
      gl.blendEquation(gl.FUNC_ADD);
    }

    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.emptyVao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.back.fbo);
    gl.viewport(0, 0, ...this.back.size);
    this.use(s.back, { uRes: this.back.size });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, this.back.tex);
    gl.generateMipmap(gl.TEXTURE_2D);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    this.use(this.compositeP, { uRes: this.back.size });
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.vao);
    this.use(s.plat);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.count);

    const count = Math.round(s.scene.particles.count * (0.15 + 0.85 * set.intensity) * Math.min(1.6, W / H / 1.6));
    gl.bindVertexArray(this.emptyVao);
    this.use(s.dust, { uIcons: this.iconTex, uIconCount: P.count, uCount: count });
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);

    if (set.debug) {
      gl.bindVertexArray(this.vao);
      this.use(this.debugP);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.count);
      gl.bindVertexArray(this.emptyVao);
    }
    if (this.dissolve != null) {
      this.dissolve += dt / DISSOLVE;
      this.use(this.dissolveP, { uOld: this.old, uT: Math.min(1, this.dissolve) });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (this.dissolve >= 1) { this.dissolve = null; gl.deleteTexture(this.old); this.old = null; }
    }
  }
}
