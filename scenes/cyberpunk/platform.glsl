// Each icon is lit from behind by its own billboard cell inside a neon frame.
vec4 platform(vec2 p, vec2 w, Cell c) {
  float hue_ = fract(w.y * .0021 + floor(uTime * .02 + c.seed) * .0);
  vec3 k = hue_ < .33 ? uPal[3] : hue_ < .66 ? uPal[2] : uPal[5];
  float top = c.icon_h + 9., bot = 47.;
  float cx = min(c.end - 4., 60.);
  vec2 q = vec2(cx, min(top - p.y, p.y + bot));
  float d = min(q.x, q.y);
  if (q.x < 6. && q.y < 6.) d = min(d, (q.x + q.y) - 5.);     // cut corners
  float a = aa(d);
  vec2 cell = p / vec2(c.half_w, 40.);
  // Dark glass with a faint moving display.
  vec3 col = mix(vec3(.010, .012, .026), behind(4.) * .30, .45);
  float back_ = exp(-dot(p - vec2(0., c.icon_h * .5), p - vec2(0., c.icon_h * .5)) * .0011);
  col += k * back_ * (.10 + .05 * sin(uTime * 1.3 + c.seed * 40.));
  col += k * .05 * step(.93, fract(w.y / 4.));
  col += k * .10 * smoothstep(.985, 1., sin(w.y * .035 - uTime * .8));
  // Shelf light that the icon stands on.
  col += k * exp(-abs(p.y + 1.) * 1.1) * smoothstep(0., 14., c.end) * 1.0 + k * exp(-max(-p.y, 0.) * .14) * step(p.y, 0.) * .16;
  // Rain drops running down the pane.
  float cxn = floor(w.x / 5.), sp = .35 + hash(vec2(cxn, 1.)) * .9;
  float y = fract(w.y / 70. + uTime * sp * .16 + hash(vec2(cxn, 2.)));
  col += (k * .6 + .1) * smoothstep(.10, .0, y) * smoothstep(2.2, .6, abs(mod(w.x, 5.) - 2.5) + 1.) * step(.72, hash(vec2(cxn, 5.))) * .5;
  float dead = 1. - .55 * step(.92, noise(vec2(uTime * 8., c.seed * 90.))) * step(.7, c.seed);
  // Bezel: dark metal, then the tube.
  float tube = smoothstep(1.5, .5, abs(d - 3.5));
  col = mix(vec3(.03, .034, .05), col, smoothstep(5.5, 6.5, d));
  col += mix(k, vec3(1), .45) * tube * 1.1 * dead;
  float joint = smoothstep(1., .3, abs(abs(p.x) - c.half_w));
  col = mix(col, vec3(.02) + k * .16, joint * .8 * step(6., d));
  float o = max(-d, 0.);
  vec3 halo = k * (exp(-o * .16) * .16 + exp(-o * .5) * .22) * dead * (.6 + .4 * uNight) * (.5 + .5 * uFx);
  return vec4(col * a + halo * (1. - a), a);
}
