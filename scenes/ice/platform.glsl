// A floe: snow on top, clear blue ice below that lets the background through, icicles.
vec4 platform(vec2 p, vec2 w, Cell c) {
  p.y += sin(uTime * .5 + w.y * .01) * .8;
  c.end += (fbm3(w * vec2(.03, .06)) - .5) * 12.;
  float cw = 11., id = floor(w.x / cw), fx = abs(fract(w.x / cw) - .5) * 2.;
  float ice_ = hash(vec2(id, 2.));
  float len = 5. + 26. * ice_ * ice_ * smoothstep(0., 24., c.end);
  float drip = 40. + len * pow(1. - fx, 1.3);
  float d = min(c.end + (p.y) * .28, min(-p.y + 1.5, p.y + drip));
  float a = aa(d);
  float snowline = -9. - 5. * fbm3(vec2(w.x * .07, 2.)) - 3. * noise(vec2(w.x * .2, 9.));
  float bumps = 2.5 * noise(vec2(w.x * .08, 4.));
  float snow = smoothstep(snowline - 1., snowline + 1., p.y);
  vec3 glass = mix(uPal[6], behind(3.5), .28);
  vec3 col = mix(glass, uPal[7], .10 + .30 * smoothstep(-20., -60., p.y));
  // Bubbles and fracture planes inside.
  float f = abs(fract((w.x * .8 + p.y * 1.3 + 14. * fbm3(w * .03)) / 37.) - .5) * 37.;
  col += uPal[7] * smoothstep(1.2, 0., f) * .22;
  vec2 g = w / 7.; vec2 h = hash2(floor(g));
  col += uPal[7] * smoothstep(1.3, .6, length((fract(g) - .3 - h * .4) * 7.)) * step(.78, h.x) * .35;
  col += uPal[7] * smoothstep(5., 0., d) * .45;
  float glint = smoothstep(.97, 1., sin(w.x * .03 + p.y * .02 - uTime * .4));
  col += uPal[4] * glint * .12 * (1. - snow);
  vec3 sn = mix(uPal[5], uPal[4], .55 + .45 * smoothstep(snowline, 1., p.y));
  col = mix(col, sn, snow);
  col = mix(col, col * .55, smoothstep(2.5, 0., abs(p.y - snowline + 2.)) * .5);
  vec3 halo = mix(uPal[7], uPal[2], uNight * .5) * exp(-max(-d, 0.) * .12) * .07 * uFx;
  return vec4(col * a + halo * (1. - a), a * mix(.92, 1., snow));
}
