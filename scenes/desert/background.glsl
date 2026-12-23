// Crest line of dune layer i.
float crest(float x, float i) {
  x += i * 5.3;
  float a = fbm3(vec2(x * (.9 - i * .11), i * 3.));
  return (a - .5) * (.17 + i * .04) + .018 * sin(x * 4. + i);
}
vec3 dune(vec2 p, float i, float y0) {
  float x = p.x + uMouse.x * .008 * (i + 1.);
  float h = y0 + crest(x, i), s = (crest(x + .02, i) - crest(x - .02, i)) / .04;
  float d = h - p.y;
  // A sharp spine runs from each summit toward us; right of it lies shadow.
  float spine = x + d * (1.1 + .4 * sin(x * 3. + i)) + (fbm3(vec2(x * 3., d * 6. + i)) - .5) * .12;
  float side = smoothstep(-.015, .02, crest(spine + .05, i) - crest(spine - .05, i) + .014);
  float ripple = sin(d * (260. - i * 40.) + 14. * fbm3(vec2(x * 7., d * 9. + i)) + x * 26.);
  vec3 lit = uPal[3] * (.96 + .05 * ripple * smoothstep(.0, .05, d)), sh = mix(uPal[4], uPal[3], .16) * (1. + .05 * ripple);
  vec3 c = mix(sh, lit, sat(side + .12 * noise(p * 5. + i)));
  c += uPal[2] * smoothstep(.006, 0., d) * .22;
  c *= .94 + .12 * hash(floor(p * 620.));
  c = mix(c, uPal[5], (3. - i) * .15);
  // Sand smoking off the crest.
  return mix(c, uPal[3], .35 * smoothstep(.03, .0, d) * noise(vec2(x * 12. - uTime * .9, d * 60.)));
}
vec3 scene(vec2 uv, vec2 p) {
  vec2 sun = mix(vec2(-.13 * uAspect, .19), vec2(-.16 * uAspect, .30), uNight);
  vec2 d = p - sun; float r = length(d);
  vec3 col = mix(uPal[1], uPal[0], smoothstep(-.12, .46, p.y));
  col += uPal[2] * (exp(-r * 4.5) * .40 + exp(-r * 18.) * .5) * (1. - .55 * uNight);
  float R = mix(.052, .036, uNight);
  float disk = smoothstep(R + .0015, R - .0015, r);
  vec3 moon = uPal[2] * (.75 + .4 * fbm3(d * 60.)) * (1. - .75 * smoothstep(R * .9, R * .4, length(d - vec2(R * .7, R * .3))));
  col = mix(col, mix(uPal[2] * 1.6, moon * 1.2, uNight), disk);
  if (uNight > .01) {
    vec2 m = rot(.6) * p;
    float milky = fbm(m * vec2(2.2, 7.) + 3.) * exp(-pow(m.y * 4.4 - .3, 2.));
    col += (uPal[5] * 1.2 + .02) * milky * milky * uNight * 1.5 * smoothstep(-.1, .2, p.y);
    vec2 g = p * 75., id = floor(g), h = hash2(id);
    col += uNight * smoothstep(.09, 0., length(fract(g) - .2 - h * .6)) * step(.72 - milky * .3, hash(id + 5.)) * (.5 + .5 * sin(uTime * (1. + h.x * 2.) + h.y * 30.)) * smoothstep(-.12, .15, p.y);
  }
  float cir = fbm(vec2(p.x * 1.2 + uTime * .006, p.y * 9. + fbm3(p * 3.) * 2.));
  col = mix(col, uPal[2], smoothstep(.55, .85, cir) * (.45 - .40 * uNight) * smoothstep(-.05, .3, p.y));
  vec3 light = mix(vec3(1.08, 1.0, .92), vec3(.16, .19, .36), uNight);

  vec2 a = uv + uMouse * .003;
  vec4 f = art(uArt0, a);
  over(col, vec4(mix(f.rgb * light, uPal[5], .30 + .25 * smoothstep(.05, -.1, p.y)), f.a), vec3(1));

  float y0[4] = float[4](-.09, -.155, -.285, -.42);
  if (p.y < y0[0] + crest(p.x + uMouse.x * .008, 0.)) col = dune(p, 0., y0[0]);
  // Dust devil wandering along the middle distance.
  float bx = (fbm3(vec2(uTime * .012, uSeed * 40.)) - .5) * .9 * uAspect - .05, by = -.17;
  float t = (p.y - by) / .36;
  if (t > 0. && t < 1.) {
    float cx = bx + .05 * sin(t * 4. + uTime * .6) * t + .02 * sin(t * 9. - uTime);
    float wd = .010 + .085 * pow(t, 1.5);
    float q = (p.x - cx) / wd;
    if (abs(q) < 1.4) {
      float an = asin(clamp(q, -1., 1.));
      float tw = fbm3(vec2(an * 1.6 + uTime * 2.6 - t * 7., t * 7. - uTime * .7)) * .65 + fbm3(vec2(an * 4. + uTime * 4. - t * 12., t * 16.)) * .35;
      float dens = smoothstep(1.25, .2, abs(q) + (tw - .5) * .9) * smoothstep(1., .5, t) * smoothstep(.25, .65, tw + .2);
      col = mix(col, mix(uPal[4], uPal[3], sat(.0 + tw * .9 - q * .3)), dens * .92);
    }
  }
  if (p.y < y0[1] + crest(p.x + uMouse.x * .016, 1.)) col = dune(p, 1., y0[1]);
  a = uv + uMouse * .008;
  vec4 m = art(uArt1, a);
  over(col, m, light);
  col += m.a * rim(uArt1, a, vec2(-.004, .002)) * uPal[2] * (.25 - .1 * uNight);
  float flick = .8 + .2 * noise(vec2(uTime * 7., 1.)) + .12 * noise(vec2(uTime * 17., 5.));
  col += emit(uGlow, a) * flick * (.08 + 1.5 * uNight) + textureLod(uGlow, a, 4.).rgb * m.a * .3 * uNight;
  if (p.y < y0[2] + crest(p.x + uMouse.x * .024, 2.)) col = dune(p, 2., y0[2]);
  if (p.y < y0[3] + crest(p.x + uMouse.x * .032, 3.)) col = dune(p, 3., y0[3]);
  // Veil of blown sand near the ground.
  float veil = fbm(vec2(p.x * 2.2 - uTime * .22, p.y * 9. + fbm3(vec2(p.x * 3. - uTime * .3, 1.)) * 2.));
  return mix(col, uPal[3], smoothstep(.48, .85, veil) * smoothstep(.0, -.35, p.y) * .32);
}
