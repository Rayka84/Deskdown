const vec2 SUN = vec2(.30, .17);

float puff(vec2 q, float t) {
  vec2 w = vec2(fbm3(q + t), fbm3(q + 5.2 - t * .7));
  return fbm(q + w * 1.1 + vec2(t * 1.3, 0.));
}
// A bank of clouds with its top near `h`; lit toward the sun, gold on the rim.
vec4 bank(vec2 p, float h, float s, float t, float id) {
  if (p.y > h + .22) return vec4(0);
  vec2 q = vec2(p.x * s + id * 9.7, (p.y - h) * s * 1.7);
  float n = puff(q, t);
  float d = n - .42 - (p.y - h) * (2.6 + s * .5);
  float a = smoothstep(.0, .16, d);
  if (a <= 0.) return vec4(0);
  vec2 l = normalize(vec2(SUN.x * uAspect - p.x, SUN.y - p.y + .3)) * .10;
  float sh = sat((n - puff(q + l * 1.6, t)) * 3.6 + .42 - d * .28);
  vec3 c = mix(uPal[5], uPal[4], smoothstep(.0, .5, sh));
  c = mix(c, uPal[3], smoothstep(.35, .95, sh));
  c += uPal[2] * smoothstep(.13, .0, abs(d - .05)) * (.55 - .35 * uNight) * smoothstep(1.3, .1, length(p - SUN * vec2(uAspect, 1.)));
  return vec4(c, a);
}
void lay(inout vec3 c, vec4 a) { c = mix(c, a.rgb, a.a); }

vec4 ship(vec2 q, float s, float n) {
  q /= s;                                      // a sheet cell is 1.25 wide, 1 high
  if (abs(q.x) > .62 || abs(q.y) > .5) return vec4(0);
  return art(uSprites, vec2((q.x + .625 + n * 1.25) / 4., q.y + .5));
}

vec3 scene(vec2 uv, vec2 p) {
  vec2 sun = SUN * vec2(uAspect, 1.);
  vec2 d = p - sun;
  float r = length(d);
  vec3 col = mix(uPal[1], uPal[0], smoothstep(-.22, .5, p.y));
  // Sun by day, moon by night, both framed in warm light.
  col += mix(uPal[2] * 1.5, uPal[2] * .16 + uPal[7] * .3, uNight) * (exp(-r * 3.) * .5 + exp(-r * 11.) * .6);
  float ang = atan(d.y, d.x);
  float rays = pow(noise(vec2(ang * 7., uTime * .05)) * noise(vec2(ang * 13. + 4., -uTime * .07)), 1.5) * 2.2;
  col += uPal[2] * rays * exp(-r * 2.1) * (.5 - .46 * uNight);
  vec3 moon = vec3(1., .95, .82) * (.75 + .35 * fbm3(d * 42.));
  col = mix(col, mix(vec3(1.7, 1.45, 1.05), moon * 1.25, uNight), smoothstep(.046, .043, r));
  if (uNight > .01) {
    vec2 g = p * 62., id = floor(g), h = hash2(id);
    float st = smoothstep(.10, .0, length(fract(g) - .2 - h * .6)) * step(.86, hash(id + 9.));
    col += st * uNight * smoothstep(-.1, .3, p.y) * (.5 + .5 * sin(uTime * (1. + h.x * 2.) + h.y * 40.)) * vec3(.9, .95, 1.2);
  }
  float veil = fbm(vec2(p.x * 1.6 + uTime * .008, p.y * 6.));
  col = mix(col, mix(uPal[3], uPal[2], .25), smoothstep(.52, .85, veil) * .35 * smoothstep(-.1, .4, p.y));
  vec3 light = mix(vec3(1.22, 1.08, .95), vec3(.30, .32, .56), uNight);

  lay(col, bank(p, -.14, 2.4, uTime * .007, 1.) * vec4(1, 1, 1, .8));
  float bob0 = .004 * sin(uTime * .3), bob = .005 * sin(uTime * .36 + 1.);
  vec2 a = uv + vec2(0, bob0) + uMouse * .004;
  vec4 f = art(uArt0, a);
  f.rgb = mix(f.rgb * light, uPal[7], .42);
  over(col, f, vec3(1));
  col += f.a * rim(uArt0, a, normalize(sun - p) * .005) * uPal[2] * 1.1;

  // Ships: slow, on wandering paths.
  for (float i = 0.; i < 3.; i++) {
    float tr = uTime * (.0045 + .002 * i) + i * .37 + uSeed, dir = i == 1. ? -1. : 1.;
    vec2 q = p - vec2((fract(tr) * 1.5 - .75) * uAspect * dir, .30 - .16 * i + .06 * sin(floor(tr) * 5.) + .008 * sin(uTime * .7 + i * 2.));
    q.x *= dir;
    vec4 s = ship(q, .17 - .035 * i, mod(i, 2.));
    s.rgb = mix(s.rgb * light, uPal[7], .12 + .12 * i);
    over(col, s, vec3(1.05));
  }
  lay(col, bank(p, -.25, 1.9, uTime * .011, 2.));

  a = uv + vec2(0, bob) + uMouse * .009;
  vec4 m = art(uArt1, a);
  over(col, m, light);
  col += m.a * rim(uArt1, a, normalize(sun - p) * .005) * uPal[2] * (1.3 - .7 * uNight);
  // Golden aura around the islands.
  col += uPal[2] * textureLod(uArt1, a, 5.5).a * (1. - m.a) * (.20 - .08 * uNight);
  col += emit(uGlow, a) * (.12 + 1.15 * uNight);

  // Waterfalls that dissolve into mist before they reach anything.
  for (int i = 0; i < 8; i++) {
    vec4 s = uSpots[i];
    if (s.w <= 0.) break;
    vec2 q = uv + (i < 2 ? vec2(0., bob0) + uMouse * .004 : vec2(0., bob) + uMouse * .009) - s.xy;
    float y = -q.y / s.w;
    if (y < 0. || y > 1. || abs(q.x) > s.z * 3.) continue;
    float x = q.x / (s.z * (.8 + y * 1.5)) + (noise(vec2(y * 6. - uTime * .7, float(i))) - .5) * .5 * y;
    float str = noise(vec2(x * 9. + float(i) * 7., y * 5. + uTime * -1.5)) * .6 + noise(vec2(x * 21., y * 9. - uTime * 2.4)) * .4;
    float al = smoothstep(1., .45, abs(x)) * mix(1., smoothstep(.35, .75, str), sat(y * 2.2)) * pow(1. - y, 1.3);
    col = mix(col, uPal[6] * mix(1.05, .75, uNight) + uPal[2] * .12, al * .9);
  }
  lay(col, bank(p, -.36, 1.45, uTime * .016, 3.));
  lay(col, bank(p, -.50, 1.05, uTime * .022, 4.));
  return col;
}
