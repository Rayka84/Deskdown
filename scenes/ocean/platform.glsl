// A ledge of reef: sandy top, encrusted front, coral polyps that glow along the rim.
vec4 platform(vec2 p, vec2 w, Cell c) {
  c.end += (fbm3(w * .05) - .5) * 16.;
  float n = fbm(w * .06);
  float depth = 42. + n * 16. * smoothstep(-6., 26., c.end);
  float d = slab(p + vec2(0., (fbm3(w * vec2(.06, .0) + 3.) - .5) * 5.), c, depth, 9.);
  float a = aa(d);
  vec2 q = w * .13;
  float relief = fbm(q) - fbm(q + vec2(-.25, .5));
  vec3 col = uPal[4] * (.75 + relief * 3.);
  col = mix(col, mix(vec3(.62, .56, .42), uPal[0], .45) * (1. - .72 * uNight), smoothstep(-10. - n * 5., -5., p.y) * .85);
  col += uPal[3] * pow(noise(w * .11 + uTime * .22) * noise(w * .13 - uTime * .19), 2.) * .5 * smoothstep(-16., 0., p.y);
  // Polyps: denser toward the edges, away from the label.
  float rimz = max(smoothstep(20., 4., c.end), smoothstep(-33., -46., p.y));
  float glow_ = 0.; vec3 gc = vec3(0);
  for (float i = 0.; i < 2.; i++) {
    float s = 9. - i * 3.;
    vec2 g = w / s + i * 31., id = floor(g), h = hash2(id);
    if (h.x + h.y > .55 + rimz * 1.1) continue;
    float r = length(fract(g) - .5 - (h - .5) * .4) * s, big = (1.2 + 2.2 * h.x) * rimz;
    vec3 k = h.y < .4 ? uPal[5] : h.y < .7 ? uPal[7] : uPal[6];
    float pulse = .6 + .4 * sin(uTime * 1.1 + h.x * 30.);
    col = mix(col, k * (.45 + .5 * pulse), smoothstep(big, big - 1., r));
    gc += k * exp(-max(r - big, 0.) * .45) * rimz * pulse;
  }
  col += gc * (.10 + .22 * uNight);
  vec3 halo = uPal[7] * exp(-max(-d, 0.) * .12) * .05 * uFx * (1. + uNight);
  return vec4(col * a + halo * (1. - a), a);
}
