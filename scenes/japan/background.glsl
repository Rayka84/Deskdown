const float SHORE = .358;

vec3 air(vec2 uv) {
  vec2 p = vec2((uv.x - .5) * uAspect, uv.y - .5);
  vec3 col = mix(uPal[1], uPal[0], smoothstep(-.12, .48, p.y));
  vec2 m = p - vec2(-.06 * uAspect, .27);
  float r = length(m);
  // Pale sun or a large moon behind thin cloud.
  col += mix(vec3(1., .9, .75), vec3(.75, .72, 1.), uNight) * (exp(-r * 6.) * .22 + smoothstep(.071, .067, r) * mix(.5, .85, uNight) * (.8 + .3 * fbm3(m * 22.)));
  float cl = fbm(vec2(p.x * 1.4 + uTime * .008, p.y * 6. + 2. * fbm3(p * 2.4 + uTime * .01)));
  col = mix(col, mix(uPal[1], uPal[2], .45), smoothstep(.48, .8, cl) * .6);
  vec2 g = p * 60., id = floor(g), h = hash2(id);
  col += uNight * smoothstep(.09, 0., length(fract(g) - .2 - h * .6)) * step(.88, hash(id + 5.)) * smoothstep(.0, .3, p.y) * .8;
  vec3 light = mix(vec3(1.08, 1.02, 1.), vec3(.24, .27, .46), uNight);
  vec2 a = uv + uMouse * .003;
  vec4 f = art(uArt0, a);
  float mist = smoothstep(.12, -.12, p.y);
  over(col, vec4(mix(f.rgb * light, uPal[1], .28 + .42 * mist), f.a), vec3(1));
  float mi = fbm(vec2(p.x * 2. - uTime * .018, p.y * 8.));
  col = mix(col, uPal[1], smoothstep(.35, .75, mi) * exp(-pow((p.y + .10) * 11., 2.)) * .75);
  a = uv + uMouse * .006;
  vec4 m1 = art(uArt1, a);
  over(col, m1, light);
  col += m1.a * rim(uArt1, a, vec2(-.002, .004)) * uPal[1] * .22;
  return col + emit(uGlow, a) * m1.a * (.12 + 1.2 * uNight);
}

// A koi seen from above. Returns colour and coverage; the body bends as it swims.
vec4 koi(vec2 q, float t, float id) {
  q.y += .16 * sin(q.x * 2.6 - t * 3.4) * smoothstep(.8, -1.3, q.x);
  float x = q.x;
  float wd = .26 * sqrt(sat((x + 1.) * .9)) * sqrt(sat((1.02 - x) * 1.1)) + .02;
  float body = wd * step(-1., x) * step(x, 1.) - abs(q.y);
  float tail = min(.34 * sat((-x - .72) * 2.) - abs(q.y) + .05 * sin(q.y * 30.), min(x + 1.5, -.72 - x));
  vec2 f = vec2(x - .28, abs(q.y) - .20);
  float fin = .17 - length((rot(-.7 - .2 * sin(t * 2.)) * (f - vec2(-.10, .10))) * vec2(.75, 1.8));
  float d = max(body, max(tail, fin));
  float spots = fbm3(q * 2.2 + id * 13.);
  vec3 base = id < .3 ? vec3(1., .42, .10) : id < .8 ? vec3(1., .93, .86) : vec3(.95, .72, .22);
  vec3 c = mix(base, id < .3 ? vec3(1., .9, .8) : vec3(.95, .20, .07), smoothstep(.50, .56, spots) * step(0., body));
  c = mix(c, vec3(.05), smoothstep(.62, .68, fbm3(q * 3. + id * 31.)) * step(.55, id) * .8);
  c *= .72 + .5 * smoothstep(0., .22, body) * step(0., body) + .2 * step(body, 0.);
  c *= 1. - .8 * smoothstep(.05, .03, length(vec2(x - .78, abs(q.y) - .10)));
  return vec4(c, smoothstep(-.02, .03, d) * (body > 0. ? 1. : .62));
}

vec3 scene(vec2 uv, vec2 p) {
  vec3 col = air(uv);
  if (uv.y < SHORE) {
    float z = (SHORE - uv.y) / SHORE;
    vec2 g = vec2(p.x / (.35 + z * .9), 1.2 / (.18 + z));
    vec2 wv = vec2(fbm3(g * vec2(4., 5.) + uTime * .16), fbm3(g * vec2(4., 5.) - uTime * .12 + 9.)) - .5;
    // Rings where petals touch down, and under the last click.
    float ring = 0.;
    for (float i = 0.; i < 2.; i++) {
      vec2 c = g * vec2(2.2, 1.6) + i * 5.7, id = floor(c);
      float cy = uTime * .11 + hash(id) * 9., t = fract(cy);
      vec2 o = fract(c) - .5 - (hash2(id + floor(cy) * 3.) - .5) * .5;
      ring += smoothstep(.022, 0., abs(length(o) - t * .42)) * pow(1. - t, 2.) * step(.45, hash(id + floor(cy)));
    }
    vec2 cl = (uv - uClick.xy) * vec2(uAspect, 1. / (.35 + z * .5));
    ring += (smoothstep(.012, 0., abs(length(cl) - uClick.z * .15)) + .6 * smoothstep(.010, 0., abs(length(cl) - uClick.z * .10))) * exp(-uClick.z * 1.3) * 1.6;
    vec3 mir = air(vec2(uv.x + wv.x * .03 * (.3 + z), 2. * SHORE - uv.y + wv.y * .06 * (.3 + z) + ring * .01));
    vec3 deep = mix(uPal[4], uPal[5], .18 + .3 * fbm(g * 1.4));
    // Pebbles on the bottom close to us.
    vec3 st = worley(g * 6. + wv * .4, 0.);
    deep = mix(deep, uPal[5] * (.4 + .5 * st.z) * (1. - .6 * st.x), smoothstep(.55, 1., z) * .35);
    vec3 fish = deep;
    for (float i = 0.; i < 7.; i++) {
      float h = hash(vec2(i, 3.)), t = uTime * (.05 + .03 * h) + i * 2.4 + uSeed * 20.;
      // Slow figure-of-eight routes, never closing on themselves.
      vec2 o = vec2(.30 * uAspect * sin(t * .71 + i) + .12 * uAspect * sin(t * 1.31 + i * 2.), -.355 + .075 * sin(t * 1.13 + i * 1.7) + .03 * sin(t * 2.3));
      vec2 v = vec2(.213 * cos(t * .71 + i) * uAspect + .157 * uAspect * cos(t * 1.31 + i * 2.), (.085 * cos(t * 1.13 + i * 1.7) + .07 * cos(t * 2.3)) * 1.7);
      vec2 dir = normalize(v);
      vec2 q = (p + wv * .012 - o) * vec2(1., 1.7);
      q = vec2(dot(q, dir), dot(q, vec2(-dir.y, dir.x))) / (.052 + .02 * h);
      if (dot(q, q) > 4.) continue;
      vec4 sh = koi(q + vec2(-.12, .42), uTime * (1. + h) + i, h);
      fish = mix(fish, fish * .45, sh.a * .7);
      vec4 k = koi(q, uTime * (1. + h) + i, h);
      fish = mix(fish, k.rgb * mix(vec3(.85, .92, .88), vec3(.22, .30, .42) + uPal[7] * .10, uNight), k.a * .92);
    }
    float fres = mix(.86, .30, smoothstep(.05, .75, z));
    vec3 water = mix(fish, mir, fres);
    water += mix(uPal[1], vec3(1), .3) * (ring * .30 + smoothstep(.70, .86, fbm3(g * vec2(5., 9.) + wv * 3.)) * .10);
    // Lily pads.
    for (float i = 0.; i < 9.; i++) {
      vec2 h = hash2(vec2(i, 11.));
      vec2 o = vec2((h.x - .5) * .9 * uAspect + .004 * sin(uTime * .3 + i), -.25 - .20 * h.y);
      float s = .022 + .03 * h.y;
      vec2 q = (p - o) * vec2(1., 2.7) / s;
      float r = length(q), an = atan(q.y, q.x) + i;
      if (r > 1.6) continue;
      water *= 1. - .35 * smoothstep(1.3, .8, length(q + vec2(-.1, .35)));
      float cut = smoothstep(.10, .16, abs(mod(an, 6.283) - 3.1));
      vec3 lf = uPal[6] * (.75 + .35 * abs(sin(an * 6.)) + .35 * smoothstep(.75, 1., r));
      water = mix(water, lf, smoothstep(1., .95, r) * cut);
      if (h.x > .55) { float fl = length((q - vec2(.1, .5)) * vec2(1., .8)); float pt = .36 + .10 * cos(atan(q.y - .5, q.x - .1) * 7.); water = mix(water, mix(vec3(1., .9, .8), uPal[3] * 1.2, smoothstep(.0, .4, fl)) * (1. - .5 * uNight), smoothstep(pt, pt - .06, fl)); }
    }
    col = mix(water, water * .6 + uPal[1] * .2, smoothstep(.02, .0, z) * .5);
  }
  col += uPal[1] * exp(-abs(uv.y - SHORE) * 24.) * .16;
  vec2 sway = vec2(.0016 * sin(uTime * .7 + uv.y * 9.) + .001 * sin(uTime * 1.7 + uv.x * 30.), .0008 * sin(uTime * 1.1 + uv.x * 22.)) * smoothstep(.2, .7, uv.y);
  vec2 a = uv + uMouse * .012 + sway;
  vec4 n = art(uArt2, a);
  over(col, n, mix(vec3(1.05, 1., 1.), vec3(.32, .30, .48), uNight));
  col += n.a * rim(uArt2, a, vec2(-.003, .003)) * uPal[1] * .22;
  float fl = .85 + .15 * noise(vec2(uTime * 3., 2.));
  col += emit(uGlow, a) * fl * (.10 + 1.3 * uNight) * max(n.a, .5);
  return col + textureLod(uGlow, a, 5.).rgb * uNight * .10;
}
