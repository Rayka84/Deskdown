// Paving of the temple: big dressed blocks, a carved frieze below the label, sand in the joints.
float glyph(vec2 q, float k) {
  q -= .5;
  if (k < .2) return max(abs(length(q) - .26), 0.) - .05;
  if (k < .4) return min(box(q, vec2(.05, .34)), box(q - vec2(0., .12), vec2(.24, .05)));
  if (k < .6) return abs(q.y + .24 * sin(q.x * 11.) * .5) - .06;
  if (k < .8) return max(abs(q.x) * 1.1 + q.y * .6 - .18, -q.y - .3);
  return min(length(q * vec2(.6, 1.2)) - .09, abs(length(q * vec2(.62, 1.25)) - .23) - .035);
}
vec4 platform(vec2 p, vec2 w, Cell c) {
  float n = fbm3(w * .05);
  c.end += (n - .5) * 7.;
  float depth = 53.;
  float chip = smoothstep(.62, .75, fbm3(w * .045 + 9.)) * 9.;
  float d = slab(p, c, depth - chip * smoothstep(-20., -50., p.y), 3.);
  float a = aa(d);
  vec2 q = w * .2;
  float relief = fbm3(q) - fbm3(q + vec2(-.3, .5));
  vec3 col = uPal[6] * (.9 + relief * 1.3);
  // Joints between blocks sit half way between icons.
  float jx = abs(p.x) - c.half_w;
  col *= 1. - .6 * smoothstep(1.6, .4, abs(jx));
  col *= .86 + .28 * hash(vec2(c.seed * 99., 1.));
  // Worn top with sand on it.
  float sand = smoothstep(-7., -4., p.y + (n - .5) * 5.);
  col = mix(col, mix(uPal[6] * 1.7, uPal[3], .55), sand);
  col += uPal[2] * smoothstep(1.4, 0., abs(p.y + 6.)) * .10;
  // Frieze.
  float fy = -p.y - 39.;
  if (fy > 0. && fy < 11.) {
    vec2 g = vec2(w.x / 11., 1. - fy / 11.);
    float s = glyph(vec2(fract(g.x), g.y), hash(vec2(floor(g.x), 7.)));
    col = mix(col, uPal[6] * .38, smoothstep(.05, -.03, s) * .8);
    col += uPal[3] * .30 * smoothstep(.08, .0, abs(s + .01)) * step(0., glyph(vec2(fract(g.x), g.y - .09), hash(vec2(floor(g.x), 7.)))) * .6;
  }
  col *= 1. - .4 * smoothstep(1.2, .2, abs(p.y + 38.5));
  // Grains trickling over the edge.
  float tr = smoothstep(.72, .8, noise(vec2(w.x * .16, 3.))) * smoothstep(.45, .7, noise(vec2(w.x * .9, p.y * .12 + uTime * 1.4)));
  col = mix(col, uPal[3], tr * .42 * smoothstep(-52., -30., p.y));
  vec3 halo = uPal[3] * tr * smoothstep(-74., -50., p.y) * .12 * step(p.y, -50.) * step(0., c.end);
  return vec4(col * a + halo * (1. - a), a);
}
