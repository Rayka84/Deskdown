// Fixed passes of the pipeline. Scene code is spliced into the marked places.
import common from "./common.glsl";

const head = "#version 300 es\n" + common;

export const fullscreenVS = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;

/** Scene background. The scene supplies: vec3 scene(vec2 uv, vec2 p). */
export const backgroundFS = (glsl) => `${head}
out vec4 o;
${glsl}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  o = vec4(max(scene(uv, vec2((uv.x - .5) * uAspect, uv.y - .5)), 0.), 1.);
}`;

/** Soft mask of icons (r) and platforms (g). One quad per icon, blended with MAX. */
export const maskVS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aCell;  // centre x, base y, half w, icon h   (canvas px)
layout(location=1) in vec4 aLink;  // left link, right link, presence, seed
uniform vec2 uCanvas; uniform float uUnit;
out vec2 vP; flat out vec4 vC; flat out float vA;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  vec2 ext = vec2(aCell.z, aCell.w * .5 + 24. * uUnit) + 60. * uUnit;
  vec2 mid = vec2(aCell.x, aCell.y + 24. * uUnit - aCell.w * .5);
  vP = q * ext; vC = vec4(ext - 60. * uUnit, 0, 0); vA = aLink.z;
  vec2 c = (mid + vP) / uCanvas * 2. - 1.;
  gl_Position = vec4(c.x, -c.y, 0, 1);
}`;
export const maskFS = `#version 300 es
precision highp float;
in vec2 vP; flat in vec4 vC; flat in float vA; uniform float uUnit; out vec4 o;
void main() {
  vec2 d = max(abs(vP) - vC.xy * .8, 0.);
  float r = 1. - smoothstep(0., 58. * uUnit, length(d));
  o = vec4(r * vA, step(0., vP.y) * r * vA, 0, 1);
}`;

/**
 * Platforms. The scene supplies: vec4 platform(vec2 p, vec2 w, Cell c), premultiplied.
 *   p: logical px (96 dpi) from the point where the icon stands, y up
 *   w: the same scale, but continuous over the whole display, so neighbours join invisibly
 */
export const platformVS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aCell;
layout(location=1) in vec4 aLink;
uniform vec2 uCanvas; uniform float uUnit;
out vec2 vP, vW; flat out vec4 vCell, vLink;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  float hw = aCell.z / uUnit + 30., top = aCell.w / uUnit + 34.;
  vP = vec2((q.x * 2. - 1.) * hw, mix(-76., top, q.y));
  vec2 px = aCell.xy + vec2(vP.x, -vP.y) * uUnit;
  vW = vec2(px.x, uCanvas.y - px.y) / uUnit;
  vCell = vec4(aCell.z / uUnit, aCell.w / uUnit, 0, 0); vLink = aLink;
  vec2 c = px / uCanvas * 2. - 1.;
  gl_Position = vec4(c.x, -c.y, 0, 1);
}`;
export const platformFS = (glsl) => `${head}
uniform sampler2D uBack; uniform vec2 uCanvas;
in vec2 vP, vW; flat in vec4 vCell, vLink; out vec4 o;
struct Cell {
  float half_w;  // half a grid cell
  float icon_h;  // icon height
  float left, right;  // how far the platform reaches from its centre
  float end;     // distance to the nearest free end, > 0 inside; large when joined on both sides
  float seed;    // stable per icon
  float edge_l, edge_r; // 1 where that side is a free end
};
// Blurred background right behind this pixel, for ice, glass and wet metal.
vec3 behind(float lod) { return textureLod(uBack, gl_FragCoord.xy / uCanvas, lod).rgb; }
// Body of a slab: top edge at 0, front face down to -depth. Rough ends, > 0 inside.
// Linear premultiplied to display values. Pure light (alpha 0) is added a little weaker.
vec3 encode(vec4 c) { return min(pow(max(c.rgb, 0.), vec3(1. / 2.2)), 1.) * mix(.55, 1., c.a); }
float slab(vec2 p, Cell c, float depth, float round_) {
  float y = min(-p.y, p.y + depth);
  float r = round_;
  vec2 q = r - min(vec2(c.end, y), r);
  return r - length(q);
}
uniform float uUnit;
float aa(float d) { return sat(d * uUnit * .8 + .5); }
vec4 mixOver(vec4 under, vec4 top) { return top + under * (1. - top.a); }
vec4 solid(vec3 c, float a) { return vec4(c * a, a); }
${glsl}
void main() {
  Cell c;
  c.half_w = vCell.x; c.icon_h = vCell.y; c.seed = vLink.w;
  c.edge_l = 1. - vLink.x; c.edge_r = 1. - vLink.y;
  c.left = c.half_w + 9. * c.edge_l; c.right = c.half_w + 9. * c.edge_r;
  // Joined sides are cut exactly in the middle between the two icons.
  if (vLink.x > .5 && vP.x < -c.half_w) discard;
  if (vLink.y > .5 && vP.x >= c.half_w) discard;
  float l = vP.x + c.left + vLink.x * 200., r = c.right - vP.x + vLink.y * 200.;
  c.end = min(l, r);
  vec4 col = platform(vP, vW, c);
  // Light around a platform ends before its quad does.
  col.rgb *= mix(smoothstep(0., 24., min(min(c.half_w + 30. - abs(vP.x), vP.y + 76.), c.icon_h + 34. - vP.y)), 1., col.a);
  // Contact shadow where the icon touches the surface.
  float sh = exp(-dot(vP * vec2(.045, .28), vP * vec2(.045, .28))) * .5 * step(-6., vP.y);
  col.rgb *= 1. - sh * step(.5, col.a);
  // Labels are white. Whatever a scene paints there must stay dark enough to read them.
  float lab = smoothstep(0., 10., c.end) * smoothstep(-2., -9., vP.y) * smoothstep(-47., -36., vP.y);
  float L = luma(col.rgb);
  col.rgb *= mix(1., .12 / (.12 + L), lab * step(.5, col.a)); // luminance stays below .12, contrast above 6:1
  o = vec4(encode(col), col.a) * vLink.z;
}`;

/**
 * Particles. The scene supplies one file with two halves:
 *   #ifdef VERT   void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info)
 *   #else         vec4 sprite(vec2 q, vec4 tint, vec4 info)     premultiplied; alpha 0 = additive
 * pos is in uv, size in 1/1000 of the display height.
 */
export const particleVS = (glsl) => `#version 300 es
#define VERT
${common}
uniform sampler2D uIcons; uniform int uIconCount; uniform float uCount; uniform vec2 uCanvas;
out vec2 vQ; flat out vec4 vTint, vInfo;
// Icon i in uv: xy = where it stands, zw = half cell width, icon height. Presence in the sign of w.
vec4 iconAt(float r) {
  if (uIconCount == 0) return vec4(-9);
  vec4 c = texelFetch(uIcons, ivec2(int(r * float(uIconCount)) % uIconCount, 0), 0);
  return vec4(c.x / uCanvas.x, 1. - c.y / uCanvas.y, c.z / uCanvas.x, c.w / uCanvas.y);
}
// Every life of a particle gets fresh random numbers, so nothing ever loops.
float life(float id, float len, out vec4 h) {
  float t = uTime / len + hash(vec2(id, 3.)), n = floor(t);
  h = hash4(vec2(id, n + floor(uSeed * 977.)));
  return t - n;
}
vec2 aroundMouse(vec2 pos, float amount) {
  vec2 d = (pos - (uMouse * .5 + .5)) * vec2(uAspect, 1.);
  return pos + normalize(d + 1e-5) / vec2(uAspect, 1.) * amount * exp(-dot(d, d) * 90.);
}
${glsl}
void main() {
  vec2 pos; float size, turn;
  particle(float(gl_InstanceID), pos, size, turn, vTint, vInfo);
  vQ = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  // Particles fade while they cross an icon.
  vTint *= 1. - .8 * texture(uMask, pos).r;
  vec2 d = rot(turn) * vQ * size * .001;
  gl_Position = vec4((pos + d / vec2(uAspect, 1.)) * 2. - 1., 0, 1);
}`;
export const particleFS = (glsl) => `${head}
in vec2 vQ; flat in vec4 vTint, vInfo; out vec4 o;
${glsl}
void main() {
  vec4 c = sprite(vQ, vTint, vInfo);
  o = vec4(min(pow(max(c.rgb, 0.), vec3(1. / 2.2)), 1.) * mix(smoothstep(0., .25, max(c.r, max(c.g, c.b))), 1., c.a), c.a);
}`;

/** Background to canvas: glow, calm area behind icons, grading. */
export const compositeFS = `${head}
uniform sampler2D uBack; uniform vec2 uCanvas; out vec4 o;
vec3 soft(vec2 uv, float lod) {
  vec2 px = exp2(lod) * .5 / uRes;
  return (textureLod(uBack, uv + px, lod).rgb + textureLod(uBack, uv - px, lod).rgb
    + textureLod(uBack, uv + vec2(px.x, -px.y), lod).rgb + textureLod(uBack, uv + vec2(-px.x, px.y), lod).rgb) * .25;
}
vec3 shoulder(vec3 c) {
  float over_ = max(max(c.r, max(c.g, c.b)) - 1., 0.);
  c = mix(c, vec3(luma(c)), sat(over_ * .18));
  return mix(c, .65 + .35 * tanh((c - .65) / .35), step(.65, c));
}
void main() {
  vec2 uv = gl_FragCoord.xy / uCanvas;
  float m = texture(uMask, uv).r;
  vec3 c = textureLod(uBack, uv, 0.).rgb;
  c = mix(c, soft(uv, 2.6), smoothstep(.25, .9, m) * .85);
  vec3 g = soft(uv, 3.) * .5 + soft(uv, 4.5) * .3 + soft(uv, 6.) * .2;
  c += max(g - .42, 0.) * .9 * uFx;
  // Pull the area around icons toward its own average and slightly down.
  vec3 avg = soft(uv, 6.);
  c = mix(c, avg, m * .3) * (1. - .28 * m);
  c *= mix(vec3(1), vec3(1.16, .95, .80), uDusk * .7);
  vec2 q = uv - .5;
  c *= 1. - dot(q, q) * .55;
  c = pow(shoulder(c), vec3(1. / 2.2));
  c += (hash(gl_FragCoord.xy + floor(uTime * 24.) * 61.) - .5) / 160.;
  o = vec4(c, 1);
}`;

/** Old frame dissolving over the new scene. */
export const dissolveFS = `${head}
uniform sampler2D uOld; uniform float uT; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float n = fbm3(vec2(uv.x * uAspect, uv.y) * 5.) * .55 + (1. - uv.y) * .35;
  float a = 1. - smoothstep(-.12, .12, uT * 1.3 - .2 - n);
  float edge = smoothstep(0., .5, a) * smoothstep(1., .5, a);
  o = vec4(texture(uOld, uv).rgb * a + edge * vec3(1., .75, .45) * .35, a);
}`;
export const debugFS = `#version 300 es
precision highp float; in vec2 vP, vW; flat in vec4 vCell, vLink; out vec4 o;
void main() {
  vec2 a = abs(vec2(vP.x, vP.y - vCell.y * .5)) - vCell.y * .5;
  vec2 b = abs(vec2(vP.x, vP.y - vCell.y * .5 + 26.)) - vec2(vCell.x - 1., vCell.y * .5 + 26.);
  float i = 1. - step(1.2, abs(max(a.x, a.y))), c = 1. - step(.7, abs(max(b.x, b.y)));
  o = vec4(1., .2, .6, 1.) * i + vec4(.1, 1., .8, 1.) * c * (1. - i);
}`;
