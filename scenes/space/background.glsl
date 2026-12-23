vec3 crater(vec2 q, vec3 a, vec3 b, float s) {
  // A lit sphere with bands of maria and craters; q in units of its radius.
  float r2 = dot(q, q);
  float z = sqrt(max(1. - r2, 0.));
  vec3 n = vec3(q, z);
  vec2 m = q / (.45 + z * .75) * s;
  float f = fbm(m * 1.6 + 5.);
  vec3 w = worley(m * 2.6, 0.), w2 = worley(m * 6. + 3., 0.);
  float c = smoothstep(.30, .22, w.x) * step(.45, w.z) + .6 * smoothstep(.28, .2, w2.x) * step(.55, w2.z);
  float lip = smoothstep(.06, 0., abs(w.x - .30)) * step(.45, w.z);
  float lit = smoothstep(-.12, .75, dot(n, normalize(vec3(-.62, .45, .62))));
  return mix(a, b, smoothstep(.35, .7, f)) * (1. - c * .32 + lip * .25) * (.035 + lit * 1.05);
}
vec3 scene(vec2 uv, vec2 p) {
  float hz = -.18;
  vec3 col = mix(uPal[1], uPal[0], smoothstep(-.24, .34, p.y));
  float thin = mix(.30, 1., uNight);
  // Nebula, folded twice, with dark dust lanes.
  vec2 q = rot(-.5) * p * 1.7 + vec2(uTime * .003, 0.);
  vec2 wq = vec2(fbm(q + uTime * .004), fbm(q + 4.7 - uTime * .003));
  float n = fbm(q * 1.4 + wq * 2.), n2 = fbm(q * 2.6 + wq.yx * 2.4 + 9.);
  float band = exp(-pow((rot(-.42) * p).y * 2.6 - .25, 2.));
  col += (uPal[2] * smoothstep(.35, .85, n) * 1.3 + uPal[3] * smoothstep(.42, .85, n2) * 1.2) * band * thin * 1.5;
  col *= 1. - .55 * smoothstep(.5, .72, fbm(q * 2.2 + 20.)) * band * thin;
  for (float i = 0.; i < 2.; i++) {
    vec2 g = p * (48. + i * 52.) + uMouse * (.3 + i * .2), id = floor(g), h = hash2(id + i * 50.);
    float s = step(.80 - band * .15, hash(id + 5. + i)), r = length(fract(g) - .2 - h * .6);
    float tw = .6 + .4 * sin(uTime * (.8 + h.x * 2.) + h.y * 40.);
    col += s * (smoothstep(.12, 0., r) + .22 * exp(-r * 9.) * step(.9, h.x)) * tw * mix(vec3(.75, .85, 1.3), vec3(1.3, 1., .8), h.y) * thin * smoothstep(hz, .02, p.y);
  }
  // A meteor now and then.
  float k = floor(uTime / 7.), t = fract(uTime / 7.) * 7.;
  vec2 st = vec2((hash(k) - .3) * uAspect, .5), v = normalize(vec2(-.8, -.45));
  vec2 e = p - st - v * t * .9;
  float al = dot(e, -v);
  col += vec3(.8, .95, 1.) * smoothstep(.0035, 0., abs(dot(e, vec2(-v.y, v.x)))) * smoothstep(.22, 0., al) * step(0., al) * step(t, 1.1) * step(.35, hash(k + 8.)) * 1.4;

  // Two moons on slow, slightly different drifts.
  vec2 m1 = p - vec2(.17 * uAspect + .012 * sin(uTime * .011), .19) + uMouse * .002;
  float R1 = .165, r1 = length(m1);
  col += uPal[1] * exp(-max(r1 - R1, 0.) * 9.) * .30;
  if (r1 < R1) col = mix(col, crater(m1 / R1, vec3(.90, .72, .62), vec3(.55, .42, .50), 1.) + col * .22 * (1. - uNight), smoothstep(R1, R1 - .0025, r1));
  vec2 m2 = p - vec2(-.02 * uAspect + .02 * sin(uTime * .017 + 2.), .33) + uMouse * .001;
  float R2 = .046, r2 = length(m2);
  col += uPal[6] * exp(-max(r2 - R2, 0.) * 26.) * .10;
  if (r2 < R2) col = mix(col, crater(m2 / R2, vec3(.45, .80, .85), vec3(.22, .42, .62), .8) + col * .15 * (1. - uNight), smoothstep(R2, R2 - .002, r2));

  vec3 light = mix(vec3(1.12, 1.0, .98), vec3(.24, .22, .40), uNight);
  vec2 a = uv + uMouse * .003;
  vec4 f = art(uArt0, a);
  over(col, vec4(mix(f.rgb * light, uPal[1], .42 + .25 * smoothstep(.0, -.2, p.y)), f.a), vec3(1));
  float du = fbm(vec2(p.x * 1.8 - uTime * .02, p.y * 7.));
  col = mix(col, uPal[1], smoothstep(.35, .8, du) * exp(-pow((p.y - hz) * 9., 2.)) * .55);
  a = uv + uMouse * .007;
  vec4 m = art(uArt1, a);
  over(col, m, light);
  col += m.a * rim(uArt1, a, vec2(.002, .004)) * uPal[1] * .55;
  // Ship systems failing: uneven pulses.
  float fail = .55 + .45 * noise(vec2(uTime * 2.3, 1.)) - .5 * step(.86, noise(vec2(uTime * 11., 4.)));
  col += emit(uGlow, a) * m.a * fail * (.45 + .9 * uNight);
  // Light of the plants spills over the ground.
  float pulse = .7 + .3 * sin(uTime * .65 + p.x * 4.);
  a = uv + uMouse * .013 + vec2(.0022 * sin(uTime * .6 + uv.x * 17. + uv.y * 4.) * smoothstep(.0, .22, uv.y), 0.);
  col += textureLod(uGlow, a, 5.).rgb * pulse * (.16 + .30 * uNight) * smoothstep(.35, .1, uv.y);
  float haze = fbm(vec2(p.x * 2. + uTime * .035, p.y * 6. + 3.));
  col = mix(col, uPal[3], smoothstep(.40, .85, haze) * smoothstep(-.12, -.34, p.y) * .28);
  vec4 nn = art(uArt2, a);
  over(col, nn, light * 1.1);
  return col + emit(uGlow, a) * nn.a * pulse * (.35 + .95 * uNight);
}
