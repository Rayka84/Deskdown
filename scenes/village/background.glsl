float mistAt(vec2 p, float s, float v, float id) {
  vec2 q = vec2(p.x * s + uTime * v + id * 7., p.y * s * 2.6);
  return fbm(q + vec2(fbm3(q * .8 + uTime * v * .6), fbm3(q + 3.7 - uTime * v * .4)) * 1.3);
}
vec4 crow(vec2 q, float flap) {
  if (max(abs(q.x), abs(q.y)) > .5) return vec4(0);
  // Two drawn poses; squeezing them vertically gives the frames in between.
  float s = sin(flap), pose = step(s, 0.);
  q.y = q.y / max(abs(s), .22);
  if (abs(q.y) > .5) return vec4(0);
  return art(uSprites, vec2((q.x + .5 + pose) * .25, q.y + .5));
}
vec3 scene(vec2 uv, vec2 p) {
  vec2 moon = vec2(.12 * uAspect, .23);
  vec2 d = p - moon; float r = length(d), R = .125;
  vec3 col = mix(uPal[1], uPal[0], smoothstep(-.18, .46, p.y));
  col += mix(uPal[1] * .35, uPal[3] * .55, uNight) * exp(-r * 4.6);
  float cr = fbm(d * 13. + 3.);
  vec3 mc = mix(vec3(1., .93, .84), vec3(1., .90, .72), uNight) * (.60 + .55 * cr) * (1. - .25 * smoothstep(.5, 1., r / R));
  col = mix(col, mix(col * .4 + mc * .62, mc * 1.02, uNight), smoothstep(R, R - .003, r) * mix(.55, 1., uNight));
  vec2 g = p * 58., id = floor(g), h = hash2(id);
  col += uNight * step(R, r) * smoothstep(.09, 0., length(fract(g) - .2 - h * .6)) * step(.84, hash(id + 5.)) * smoothstep(.0, .25, p.y) * (.5 + .5 * sin(uTime * (1. + h.x) + h.y * 30.));
  float cl = mistAt(p, 1.5, .012, 1.);
  col = mix(col, mix(uPal[0], uPal[2], .55), smoothstep(.42, .74, cl) * .72 * smoothstep(-.1, .2, p.y));
  col += uPal[3] * smoothstep(.10, .0, abs(cl - .46)) * exp(-r * 5.) * .30;
  // Crows circling the moon.
  for (float i = 0.; i < 7.; i++) {
    float a = uTime * (.10 + .025 * hash(i)) * (mod(i, 3.) < 1. ? -1. : 1.) + i * 1.9 + uSeed * 9.;
    vec2 o = moon + vec2((.23 + .06 * i) * cos(a), .05 + (.06 + .012 * i) * sin(a * 1.0 + .5) + .012 * sin(uTime * .9 + i));
    float dir = sin(a) * (mod(i, 3.) < 1. ? -1. : 1.) > 0. ? -1. : 1.;
    float turn_ = sat(abs(sin(a)) * 3.) * .8 + .2;
    vec2 q = (p - o) / (.050 + .012 * sin(a)); q.x *= dir / turn_;
    float glide = smoothstep(.45, .6, noise(vec2(uTime * .35, i * 5.)));
    vec4 c = crow(q, mix(1.2, uTime * 8. + i * 2., glide));
    over(col, vec4(mix(c.rgb, uPal[0], .22), c.a), vec3(1));
  }
  vec3 light = mix(vec3(1.10, 1.02, 1.12), vec3(.30, .26, .48), uNight);
  vec2 a = uv + uMouse * .003;
  vec4 f = art(uArt0, a);
  over(col, vec4(mix(uPal[7], uPal[1], smoothstep(.05, -.25, p.y) * .4), f.a), vec3(1));
  float m1 = mistAt(p, 1.7, .018, 2.);
  col = mix(col, uPal[3], smoothstep(.36, .74, m1) * exp(-pow((p.y + .16) * 6., 2.)) * .85);

  a = uv + uMouse * .007;
  vec4 m = art(uArt1, a);
  over(col, m, light);
  col += m.a * rim(uArt1, a, normalize(moon - p) * .004) * mix(uPal[1], uPal[3], uNight) * .55;
  float candle = .84 + .16 * noise(vec2(uTime * 3.2, floor(uv.x * 14.))) ;
  col += emit(uGlow, a) * m.a * candle * (.28 + 1.0 * uNight);

  // Chimney smoke and the brew.
  for (int i = 0; i < 5; i++) {
    vec4 s = uSpots[i];
    if (s.w < .5) break;
    vec2 q = p - (vec2((s.x - .5) * uAspect, s.y - .5) - uMouse * .007 * vec2(uAspect, 1.));
    bool brew = s.w > 1.5;
    float y = q.y / (brew ? .42 : .30);
    if (y < 0. || y > 1.) continue;
    float cx = (brew ? .05 : .11) * y * y * (1. + .4 * sin(uTime * .2)) + .022 * sin(y * 7. - uTime * .9 + float(i)) * y;
    float wd = (brew ? .024 : .008 * s.z) + (brew ? .075 : .06) * y;
    float n = fbm(vec2(q.x * 15. - y * 2., q.y * 11. - uTime * .42 + float(i) * 5.));
    float al = smoothstep(1., .0, abs(q.x - cx) / wd + (n - .5) * 1.4) * smoothstep(1., .25, y);
    vec3 sm = brew ? mix(uPal[5], uPal[3], y * .8) * (.8 + .5 * uNight) : mix(uPal[3], uPal[2], .3);
    col = mix(col, sm, al * (brew ? .70 : .5));
  }
  float m2 = mistAt(p, 1.25, .028, 3.);
  col = mix(col, mix(uPal[2], uPal[3], .45), smoothstep(.36, .76, m2) * smoothstep(-.08, -.30, p.y) * .82);
  a = uv + uMouse * .013;
  vec4 n = art(uArt2, a);
  over(col, n, light * mix(1.1, .9, uNight));
  float fire = .72 + .28 * noise(vec2(uTime * 6., 2.)) ;
  col += emit(uGlow, a) * n.a * fire * (.40 + .85 * uNight);
  col += textureLod(uGlow, a, 5.).rgb * fire * (.05 + .18 * uNight);
  float m3 = mistAt(p, .9, .045, 4.);
  return mix(col, uPal[2] * 1.15, smoothstep(.40, .80, m3) * smoothstep(-.26, -.5, p.y) * .75);
}
