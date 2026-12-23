// Shared by every shader. Integer hashing keeps the noise clean no matter how long we run.
precision highp float;
precision highp int;
precision highp sampler2D;

uniform vec2 uRes;        // size of the current target in px
uniform float uAspect;    // width / height
uniform float uTime;      // seconds, starts at a random offset
uniform float uSeed;      // changes on every (re)start of a scene
uniform float uNight;     // 0 day .. 1 night
uniform float uDusk;      // 1 around sunrise and sunset
uniform float uFx;        // effect strength 0..1 from the settings
uniform vec3 uPal[8];     // scene palette, already mixed between day and night, linear
uniform vec2 uMouse;      // -1..1, smoothed
uniform vec4 uClick;      // xy = uv of last desktop click, z = seconds since
uniform vec4 uGrid;       // icon grid in uv: x of a cell centre, y of an icon base, cell w, cell h
uniform vec4 uSpots[16];  // positions the painter hands to the shader, in uv
uniform sampler2D uMask;  // r = near an icon, g = on a platform
uniform sampler2D uArt0, uArt1, uArt2, uGlow, uSprites;

#define PI 3.14159265
#define sat(x) clamp(x, 0., 1.)

uint ihash(ivec2 v) {
  uvec2 q = uvec2(v) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334673u;
  return n ^ (n >> 15u);
}
float hash(vec2 p) { return float(ihash(ivec2(floor(p)))) / 4294967295.; }
float hash(float x) { return hash(vec2(x, 17.)); }
vec2 hash2(vec2 p) {
  uint n = ihash(ivec2(floor(p)));
  return vec2(n & 0xffffu, n >> 16u) / 65535.;
}
vec4 hash4(vec2 p) { return vec4(hash2(p), hash2(p + vec2(37., 91.))); }

float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
const mat2 M2 = mat2(1.6, 1.2, -1.2, 1.6);
float fbm3(vec2 p) {
  float s = noise(p) * .5; p = M2 * p + 7.3;
  s += noise(p) * .25; p = M2 * p + 3.1;
  return (s + noise(p) * .125) / .875;
}
float fbm(vec2 p) {
  float s = 0., a = .5;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = M2 * p + 5.7; a *= .5; }
  return s / .96875;
}
float ridged(vec2 p) {
  float s = 0., a = .5;
  for (int i = 0; i < 4; i++) { s += a * (1. - abs(noise(p) * 2. - 1.)); p = M2 * p + 1.7; a *= .5; }
  return s / .9375;
}
// xy = distance to nearest and second nearest cell point, z = cell id
vec3 worley(vec2 p, float move) {
  vec2 i = floor(p), f = p - i;
  vec3 r = vec3(8., 8., 0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y), h = hash2(i + o);
    vec2 d = o + .5 + (h - .5) * .8 + move * .15 * sin(uTime * .6 + 6.28 * h) - f;
    float l = dot(d, d);
    if (l < r.x) r = vec3(l, r.x, h.x); else if (l < r.y) r.y = l;
  }
  return vec3(sqrt(r.xy), r.z);
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(p - a - d * sat(dot(p - a, d) / dot(d, d)));
}
float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }

// Painted layers: linear colour, straight alpha.
vec4 art(sampler2D t, vec2 uv) {
  vec4 c = texture(t, uv);
  return vec4(pow(c.a > .002 ? c.rgb / c.a : vec3(0), vec3(2.2)), c.a);
}
void over(inout vec3 col, vec4 a, vec3 light) { col = mix(col, a.rgb * light, a.a); }
// Edge of a painted layer that faces `dir`.
float rim(sampler2D t, vec2 uv, vec2 dir) {
  return sat(texture(t, uv).a - texture(t, uv + dir / vec2(uAspect, 1.)).a);
}
vec3 emit(sampler2D t, vec2 uv) { return pow(texture(t, uv).rgb, vec3(2.2)); }
// Same as the background would do, for things drawn later.
vec3 pal(float i) { return uPal[int(i)]; }
