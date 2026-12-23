// A small cloud under each icon group: gilded crest, dusky belly that carries the label.
float lump(vec2 w, float t) { return fbm(w * .042 + vec2(t, fbm3(w * .03 - t))); }
vec4 platform(vec2 p, vec2 w, Cell c) {
  float t = uTime * .035;
  float n = lump(w, t);
  // Scalloped outline: bumps along the crest and larger ones below.
  float up = -p.y + abs(sin(w.x * .085 + n * 2.)) * 3.5 + n * 6. - 3.;
  float dn = p.y + 40. + abs(sin(w.x * .055 + 1. + n)) * 13. + n * 10.;
  float side = max(30. - c.end, 0.) * .8;
  float d = min(up, dn) - side * side * .035;
  float a = smoothstep(-1.5, 7., d);
  float relief = lump(w + vec2(5., 9.), t) - n;
  float crest = smoothstep(-15., 1., p.y + n * 5.);
  vec3 col = mix(uPal[5], uPal[4], sat(.30 + relief * -3.2));
  col = mix(col, uPal[3], crest * sat(.85 - relief * 2.));
  col += uPal[2] * smoothstep(9., 0., up) * (.5 - .25 * uNight);
  col += uPal[2] * smoothstep(9., 0., dn) * .10;
  vec3 halo = uPal[2] * exp(-max(-d, 0.) * .10) * .10 * (.8 + .2 * sin(uTime * .6 + w.x * .01)) * uFx * (1. - .55 * uNight);
  return vec4(col * a + halo * (1. - a), a);
}
