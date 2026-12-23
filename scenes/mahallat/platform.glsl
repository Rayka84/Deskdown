// A slab of vein-cut travertine with a planted border of chrysanthemums.
vec4 bloom(vec2 q, float s, float id) {
  float r = length(q) / s, an = atan(q.y, q.x);
  if (r > 1.25) return vec4(0);
  vec3 k = id < .25 ? uPal[4] : id < .5 ? uPal[5] : id < .7 ? vec3(.95, .92, .88) * (1. - .65 * uNight) : id < .85 ? uPal[5] * vec3(.6, .3, .75) : uPal[4] * vec3(1.1, .55, .4);
  float edge = .84 + .16 * abs(sin(an * 6.5 + id * 20.));
  float inner = abs(sin(an * 4.5 + 1. + id * 9.)) * smoothstep(.75, .35, r);
  vec3 c = k * (.48 + .55 * smoothstep(1., .1, r) + .22 * inner + .20 * abs(sin(an * 6.5 + id * 20.)));
  return solid(c, smoothstep(edge + .10, edge - .08, r));
}
vec4 platform(vec2 p, vec2 w, Cell c) {
  float n = fbm3(w * .05);
  c.end += (n - .5) * 5.;
  float d = slab(p, c, 43., 3.);
  float a = aa(d);
  // Bands of travertine run level through the whole row, with open pits along them.
  float band = fbm3(vec2(w.x * .012, w.y * .20 + 1.6 * fbm3(vec2(w.x * .02, w.y * .05))));
  float fine = noise(vec2(w.x * .05, w.y * 1.1));
  vec3 st = mix(uPal[3] * vec3(.62, .47, .34), uPal[3], smoothstep(.28, .72, band * .8 + fine * .25));
  vec2 pg = vec2(w.x * .10, w.y * .42), pi = floor(pg);
  float pit = smoothstep(.42, .22, length((fract(pg) - .5) * vec2(.8, 1.2) + (hash2(pi) - .5) * .3)) * step(.80, hash(pi + 7.)) * smoothstep(.55, .35, band);
  vec3 col = st * .72 * (1. - .55 * pit);
  float top = smoothstep(-8., -6.6, p.y);
  col = mix(col, st * 1.12 + .02, top);
  col += vec3(1., .95, .85) * smoothstep(1.3, .2, abs(p.y + 7.)) * mix(.16, .06, uNight);
  col *= 1. - .5 * smoothstep(1.2, .3, abs(abs(p.x) - c.half_w)) * step(p.y, -7.);
  col *= .72 + .28 * smoothstep(-44., -34., p.y);
  vec4 res = vec4(col * a, a);
  // Flower bed under the slab: leaves first, then two staggered rows of blooms.
  float ends = smoothstep(-6., 10., c.end);
  float leaf = fbm3(w * .16 + sin(uTime * .8 + w.x * .05) * .15);
  float la = smoothstep(.0, .12, leaf - .42 - max(-p.y - 50., 0.) * .045 - max(p.y + 40., 0.) * .12) * smoothstep(-8., 2., c.end);
  res = mixOver(solid(mix(vec3(.07, .15, .05), vec3(.18, .28, .08), leaf) * (1. - .65 * uNight), la), res);
  for (float k = 0.; k < 2.; k++) {
    float cw = 13., gx = w.x / cw + k * .5;
    for (float o = -1.; o <= 1.; o++) {
      float i = floor(gx) + o;
      vec2 h = hash2(vec2(i, 3. + k * 9.));
      if (h.x < .22) continue;
      float x = (gx - i - .5) * cw, s = 4.6 + 3.2 * h.y;
      float bob = sin(uTime * (.9 + h.x * .5) + i * 1.7) * .7;
      // A bloom belongs to the platform only when its centre does.
      float inside = smoothstep(2., 8., c.end + x * sign(p.x) * (p.x > 0. ? 1. : 1.) * -0.);
      vec4 b = bloom(vec2(x - bob * .5, p.y + 47. + k * 5. - (h.y - .5) * 5. - bob * .3), s, fract(h.x * 7.3 + h.y));
      res = mixOver(b * inside, res);
    }
  }
  vec3 halo = uPal[7] * exp(-max(-d, 0.) * .10) * .06 * uFx * uNight;
  return res + vec4(halo * (1. - res.a), 0.);
}
