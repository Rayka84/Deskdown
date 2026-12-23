const float CURB = .222;

// Three programmes for the billboards. q is -1..1.
vec3 advert(vec2 q, float kind, float seed) {
  float slot = floor(uTime / 9. + seed), t = fract(uTime / 9. + seed);
  vec3 a = pal(2. + mod(slot, 4.)), b = pal(2. + mod(slot + 1. + kind, 4.));
  vec3 c;
  float mode = mod(slot + kind * 2., 3.);
  if (mode < 1.) {
    // A sun behind waves.
    float r = length(q - vec2(0., .15));
    c = mix(b * .25, a, smoothstep(.62, .58, r) * step(.0, sin(q.y * 34. - uTime * 2.) + .7 + q.y));
    float w = q.y + .45 + .12 * sin(q.x * 5. + uTime * 1.4) + .05 * sin(q.x * 11. - uTime);
    c = mix(b * .9, c, smoothstep(-.02, .02, w));
    c = mix(b * .35, c, smoothstep(-.02, .02, w + .25 + .05 * sin(q.x * 9. + uTime * 2.)));
  } else if (mode < 2.) {
    // An eye that looks around.
    vec2 look = (vec2(noise(vec2(floor(uTime * .7), 1.)), noise(vec2(floor(uTime * .7), 2.))) - .5) * .4;
    float lid = 1. - .95 * smoothstep(.96, 1., sin(uTime * .9));
    float eye = length(q * vec2(.75, 1.)) + abs(q.y) * .5 / lid;
    float iris = length(q - look);
    c = a * .12 + a * smoothstep(.05, .0, abs(eye - .72));
    c += step(eye, .72) * (b * smoothstep(.40, .36, iris) * (.4 + .6 * noise(vec2(atan(q.y - look.y, q.x - look.x) * 9., iris * 5.))) + a * .10) * step(.15, iris);
    c += vec3(.9) * smoothstep(.07, .04, length(q - look - vec2(.10, .12)));
  } else {
    // Rising bars.
    float x = floor((q.x + 1.) * 7.), h = noise(vec2(x * 3., uTime * 1.3)) * 1.7 - .9;
    c = mix(a * .10, mix(a, b, q.y * .5 + .5), step(q.y, h) * step(.22, fract((q.x + 1.) * 7.)));
    c += b * .9 * smoothstep(.05, .02, abs(q.y - h - .08)) * step(.22, fract((q.x + 1.) * 7.));
  }
  // Changes over with a glitch; scan lines and a slow refresh bar.
  float gl = smoothstep(.04, .0, min(t, 1. - t));
  c = mix(c, a * step(.5, hash(vec2(floor(q.y * 12.), floor(uTime * 24.)))), gl * .8);
  return c * (.82 + .18 * sin(q.y * 90.)) * (1. + .25 * smoothstep(.1, .0, abs(fract(uTime * .13 + q.y * .5) - .5)));
}

vec3 city(vec2 uv, float lod) {
  vec2 p = vec2((uv.x - .5) * uAspect, uv.y - .5);
  vec3 col = mix(uPal[1], uPal[0], smoothstep(-.28, .42, p.y));
  float cl = fbm(vec2(p.x * 1.5 + uTime * .012, p.y * 3.4));
  col = mix(col, mix(uPal[7], uPal[1], .4), smoothstep(.4, .8, cl) * .55);
  // Distant lightning, rarely.
  float k = floor(uTime * .11), f = fract(uTime * .11) * 9.;
  col += uPal[7] * step(.72, hash(k + 3.)) * exp(-f * 5.) * (1. + sin(f * 40.)) * smoothstep(.35, .7, cl) * 1.6;
  float on = mix(.42, 1.15, uNight);
  vec3 light = mix(vec3(1.25, 1.2, 1.25), vec3(.30, .28, .42), uNight);

  vec2 a = uv + uMouse * .003;
  vec4 m0 = art(uArt0, a);
  vec2 am = uv + uMouse * .007;
  vec4 m1 = art(uArt1, am);
  vec3 gl = pow(textureLod(uGlow, am, lod).rgb, vec3(2.2));
  float fog = smoothstep(.62, .2, uv.y);
  over(col, vec4(mix(m0.rgb * light, uPal[7], .35 + .4 * fog), m0.a), vec3(1));
  col += gl * (1. - m1.a) * on * .8 * m0.a;
  // Traffic between the towers.
  for (float i = 0.; i < 3.; i++) {
    float y = .60 + i * .085, dir = mod(i, 2.) < 1. ? 1. : -1., s = .034 + .012 * i;
    float x = uv.x * uAspect * dir * 2.2 + uTime * s * 3. + i * 5., id = floor(x);
    float yy = uv.y - y - .012 * sin(uv.x * 5. + i) - .02 * (hash(vec2(id, i)) - .5);
    vec2 q = vec2(fract(x) - .5, yy * 24.);
    if (hash(vec2(id, i + 4.)) > .45) {
      col += (dir > 0. ? vec3(1., .16, .10) : vec3(1., .92, .75)) * (exp(-dot(q, q) * 90.) * 2.2 + .5 * exp(-abs(q.y) * 16.) * smoothstep(.0, .35, q.x) * smoothstep(.5, .1, q.x)) * (1. - .5 * m1.a);
      col = mix(col, vec3(.02), smoothstep(.10, .07, length(q * vec2(1., 2.) - vec2(.06, 0.))) * .8);
    }
  }
  over(col, vec4(mix(m1.rgb * light, uPal[7], .10 + .35 * fog), m1.a), vec3(1));
  float buzz = 1. - .5 * step(.93, noise(vec2(uTime * 9., floor(uv.x * 9.)))) * step(.6, hash(floor(uv.x * 9.)));
  col += gl * m1.a * on * buzz;
  for (int i = 0; i < 3; i++) {
    vec4 s = uSpots[i * 2]; float kind = uSpots[i * 2 + 1].z;
    vec2 q = (am - s.xy) / s.zw;
    if (max(abs(q.x), abs(q.y)) < 1.) col = advert(q * vec2(min(1., s.z * uAspect / s.w), min(1., s.w / (s.z * uAspect))), kind, float(i) * .37 + uSeed) * (.75 + .55 * uNight);
    else col += pal(2. + mod(floor(uTime / 9. + float(i) * .37 + uSeed), 4.)) * exp(-length(max(abs(q) - 1., 0.) * s.zw * vec2(uAspect, 1.)) * 14.) * .16 * on;
  }
  // Searchlights.
  for (float i = 0.; i < 2.; i++) {
    vec2 o = p - vec2((i - .4) * .5 * uAspect, -.2);
    float an = atan(o.x, o.y) - .5 * sin(uTime * .09 + i * 2.6);
    col += uPal[3] * exp(-an * an * 1100.) * .12 * smoothstep(0., .4, o.y) * uNight * (1. - m1.a);
  }
  return col + pow(textureLod(uGlow, am, 6.).rgb, vec3(1.6)) * on * .5;
}

vec3 scene(vec2 uv, vec2 p) {
  vec3 col;
  if (uv.y > CURB) col = city(uv, 0.);
  else {
    float z = CURB - uv.y, d = .05 / (z + .02);
    vec2 g = vec2(p.x * d * 5., d * 5.);
    // Puddles mirror cleanly, rough asphalt smears the lights downwards.
    float pud = smoothstep(.46, .60, fbm(g * vec2(.55, 1.) + 3.));
    float grit = noise(g * 26.) - .5;
    vec2 wob = vec2(0);
    for (float i = 0.; i < 3.; i++) {
      vec2 c = g * (2.4 + i) + i * 7.3, id = floor(c);
      float cy = uTime * (1.1 + .2 * i) + hash(id) * 7., t = fract(cy);
      vec2 o = fract(c) - .5 - (hash2(id + floor(cy) * 3.) - .5) * .5;
      float r = length(o);
      wob += o / (r + .01) * smoothstep(.07, .0, abs(r - t * .5)) * (1. - t);
    }
    vec2 r = vec2(uv.x + grit * .016 * (1. - pud) + wob.x * .010, 2. * CURB - uv.y + grit * .13 * (1. - pud) * (.3 + z * 4.) + wob.y * .016);
    vec3 mir = city(r, mix(3.4, .6, pud)) * .5 + city(r + vec2(0., .05 + .10 * z), mix(4.4, 1., pud)) * .5;
    col = uPal[6] * (.7 + .5 * noise(g * 14.)) + mir * mix(.34, .82, pud);
    // Lane marks.
    float lane = smoothstep(.10, .05, abs(p.x * d * 2. - .4)) * step(.45, fract(d * 2.6));
    col = mix(col, uPal[4] * .4 + mir * .4, lane * .4);
    col = mix(uPal[6] * 1.6 + mir * .15, col, smoothstep(.0, .008, z));
  }
  vec2 a = uv + uMouse * .012;
  vec4 n = art(uArt2, a);
  over(col, n, mix(vec3(1.), vec3(.55), uNight));
  col += emit(uGlow, a) * n.a * (.5 + .7 * uNight);
  // Steam from the noodle stand.
  vec2 s = (p - vec2(-.08 * uAspect, -.16)) * vec2(1. , 1.);
  float st = fbm(vec2(s.x * 9. + sin(s.y * 8. - uTime * .5) * .5, s.y * 6. - uTime * .35));
  col += mix(uPal[4], uPal[7], .5) * smoothstep(.38, .8, st) * exp(-s.x * s.x * 90.) * smoothstep(.0, .04, s.y) * smoothstep(.34, .05, s.y) * .5;
  // Sheets of rain.
  float sheet = fbm3(vec2(p.x * 2. + p.y * .5 + uTime * .3, uTime * .2));
  float fine = noise(vec2(p.x * 190. + p.y * 26., p.y * 5. + uTime * 7.5));
  return col + uPal[7] * (smoothstep(.72, .95, fine) * .14 + .05) * sheet;
}
