// Flat stepping stones of the pond, mossy at the ends, with a ripple of light underneath.
vec4 platform(vec2 p, vec2 w, Cell c) {
  float n = fbm3(w * .045);
  // Each icon has its own stone; neighbours touch with a mossy gap.
  float jx = c.half_w + 5. - abs(p.x);
  float own = mix(min(c.end, 60.), 60., 0.);
  float d = slab(p + vec2(0., (n - .5) * 4.), c, 43. + (n - .5) * 10., 15.);
  float a = aa(d);
  vec2 q = w * .17;
  float relief = fbm(q) - fbm(q + vec2(-.3, .5));
  vec3 stone_ = mix(vec3(.20, .22, .24), vec3(.075, .085, .15), uNight);
  float tone = .75 + .4 * hash(vec2(c.seed * 77., 2.));
  vec3 col = stone_ * tone * (.8 + relief * 2.6 + .25 * noise(w * .5));
  float top = smoothstep(-10., -5., p.y + (n - .5) * 5.);
  col = mix(col, stone_ * 2.1 * (.9 + relief * 1.5), top);
  col += uPal[1] * .08 * smoothstep(1.6, 0., abs(p.y + 1.5));
  // Moss at the ends, in the gaps and in patches along the lip.
  float gap = smoothstep(7., 1.5, abs(abs(p.x) - c.half_w) + n * 5.);
  float moss = max(smoothstep(24., 4., c.end + n * 16.), max(gap, smoothstep(.60, .74, fbm3(w * .07 + 7.)) * smoothstep(-16., -4., p.y)));
  vec3 green = uPal[6] * (.55 + .9 * noise(w * .8)) * (.8 + relief * 2.);
  col = mix(col, green, moss * .9);
  col = mix(col, uPal[5] * .5, smoothstep(-36., -48., p.y) * .4);
  // Water line lapping below.
  float r = max(-d, 0.);
  float rip = smoothstep(1.4, .2, abs(r - 5. - 2. * sin(uTime * .8 + w.x * .03))) * .22 + smoothstep(1.2, .2, abs(r - 11. - 2. * sin(uTime * .8 + w.x * .03 + 1.))) * .10;
  vec3 halo = uPal[5] * rip * smoothstep(-24., -42., p.y) * .30;
  return vec4(col * a + halo * (1. - a), a);
}
