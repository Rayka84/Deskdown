float caustic(vec2 q) {
  vec2 w = vec2(fbm3(q + uTime * .11), fbm3(q - uTime * .09 + 4.));
  float a = 1. - abs(noise(q * 1.6 + w * 2.) * 2. - 1.), b = 1. - abs(noise(q * 2.3 - w * 2. + 7.) * 2. - 1.);
  return pow(a * b, 4.);
}
vec3 water(vec2 p) {
  float y = p.y + .5;
  vec3 c = mix(uPal[2], uPal[1], smoothstep(.0, .62, y + .08 * p.x));
  return mix(c, uPal[0], smoothstep(.55, 1.12, y) * .9);
}
vec3 scene(vec2 uv, vec2 p) {
  vec3 col = water(p);
  // Shafts of light swinging with the swell.
  vec2 src = vec2(.16 * uAspect, .95);
  vec2 d = p - src;
  float ang = atan(d.x, -d.y);
  float rays = 0.;
  for (float i = 0.; i < 3.; i++)
    rays += pow(noise(vec2(ang * (9. + i * 8.) + i * 11. + uTime * (.05 - i * .035), uTime * .06 + i * 3.)), 3.) * (1. - i * .22);
  rays *= smoothstep(1.7, .3, length(d));
  col += uPal[3] * rays * (.42 - .20 * uNight);
  // Ripples of the surface seen from below.
  col += uPal[3] * caustic(vec2(p.x * 3., (p.y - .5) * 14.)) * smoothstep(.30, .52, p.y) * .5;

  vec3 fog = water(vec2(p.x, max(p.y, -.12)));
  vec2 a = uv + uMouse * .003;
  vec4 f = art(uArt0, a);
  over(col, vec4(mix(f.rgb * uPal[1] * 1.6, fog, .62), f.a), vec3(1));

  // The whale passes between the far city and us.
  float tr = uTime * .0042 + uSeed * 3., k = floor(tr), dir = hash(k) > .5 ? 1. : -1.;
  vec2 q = p - vec2((fract(tr) * 2.2 - 1.1) * uAspect * dir, .13 + .10 * hash(k + 3.) + .02 * sin(uTime * .16));
  q.x *= dir;
  float s = .23;
  q.y += sin(q.x * 7. - uTime * .9) * .012 * smoothstep(.2, -.4, q.x);
  vec2 su = q / s;
  if (abs(su.x) < .98 && abs(su.y) < .49) {
    vec4 wh = art(uSprites, vec2((su.x + 1.) * .25, su.y + .5));
    wh.rgb = mix(wh.rgb * (uPal[1] * 1.5 + .04), fog, .50) + uPal[3] * rays * .18;
    over(col, wh, vec3(1));
  }
  // A shoal that turns together.
  for (float i = 0.; i < 14.; i++) {
    vec2 h = hash2(vec2(i, 5.));
    vec2 c = vec2(.10 * uAspect + .30 * uAspect * sin(uTime * .05 + uSeed * 6.), .02 + .05 * sin(uTime * .09));
    vec2 o = c + (h - .5) * vec2(.34, .16) + .012 * vec2(sin(uTime * .7 + i), cos(uTime * .5 + i * 2.));
    vec2 e = (p - o) / .022; e.x *= cos(uTime * .05 + uSeed * 6.) > 0. ? 1. : -1.;
    e.y += .12 * sin(e.x * 3. - uTime * 6. + i);
    if (abs(e.x) < .98 && abs(e.y) < .4) over(col, art(uSprites, vec2((e.x + 1.) * .125 + .5, e.y * .5 + .5)), mix(fog * 1.8, uPal[3], .25));
  }

  vec3 light = mix(vec3(.72, .98, 1.02), vec3(.16, .30, .46), uNight);
  a = uv + uMouse * .007;
  vec4 m = art(uArt1, a);
  vec3 lit = m.rgb * light;
  lit += lit * caustic(vec2(p.x * 7., p.y * 9.)) * (3.4 - 1.6 * uNight) * smoothstep(-.6, .3, rim(uArt1, a, vec2(0., .03)) + .3);
  lit += m.rgb * uPal[3] * rays * .5;
  over(col, vec4(mix(lit, fog, .30), m.a), vec3(1));
  col += m.a * rim(uArt1, a, vec2(.001, .005)) * uPal[3] * (.35 - .15 * uNight);
  col += emit(uGlow, a) * (1. - texture(uArt2, uv + uMouse * .013).a) * (.25 + .8 * uNight);

  // Kelp swaying behind the reef.
  for (float i = 0.; i < 9.; i++) {
    float side = i < 4. ? -1. : 1., h = hash(i + 20.);
    float x0 = side * uAspect * (.5 - .035 * mod(i, 5.) - .03 * h), top = -.12 + .30 * h;
    float t = sat((p.y + .5) / (top + .5));
    if (p.y > top) continue;
    float cx = x0 + .035 * sin(uTime * .45 + i * 1.7 + t * 3.2) * t * t + .008 * sin(t * 14. + uTime * .5 + i);
    float leaf = .010 * sqrt(1. - t) * (.6 + .8 * abs(sin(t * 34. + i)));
    float al = smoothstep(leaf, leaf * .5, abs(p.x - cx));
    col = mix(col, mix(vec3(.05, .16, .10), uPal[1] * .45, .45) * (1. - .55 * uNight) + uPal[3] * rays * .06, al * .85);
  }
  a = uv + uMouse * .013 + vec2(.0014 * sin(uTime * .8 + uv.y * 26. + uv.x * 9.) * smoothstep(.02, .2, uv.y), 0.);
  vec4 n = art(uArt2, a);
  float pulse = .72 + .28 * sin(uTime * .8 + noise(p * 5.) * 7.);
  over(col, n, light * 1.05);
  col += emit(uGlow, a) * n.a * pulse * (.28 + .95 * uNight);
  col += textureLod(uGlow, a, 5.).rgb * pulse * (.12 + .30 * uNight);
  return col;
}
