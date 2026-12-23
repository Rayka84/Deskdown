// Flat basalt ledge: warm top, columnar front, melt glowing through the cracks underneath.
vec4 platform(vec2 p, vec2 w, Cell c) {
  float n = fbm3(w * .09), rough = (n - .5) * 9.;
  c.end += (fbm3(w * vec2(.02, .07)) - .5) * 14.;
  // Underside breaks off in column steps.
  float col_ = floor(w.x / 13.), step_ = hash(vec2(col_, 4.));
  float depth = 41. + step_ * 13. * smoothstep(-4., 26., c.end);
  float d = slab(p + vec2(0, 1), c, depth, 4.);
  float top = smoothstep(-9., -5., p.y + rough * .2);
  vec2 q = w * .16;
  float relief = fbm3(q) - fbm3(q + vec2(-.3, .5));
  vec3 face = uPal[4] * (.85 + relief * 2.2) * (.7 + .5 * hash(vec2(col_, 9.)));
  face *= 1. - .6 * smoothstep(1.6, .2, abs(fract(w.x / 13.) - .5) * -13. + 6.5);
  vec3 surf = mix(uPal[3], vec3(luma(uPal[3])) * 1.3, .3) * (1.55 + relief * 2.) + .015;
  vec3 col = mix(face, surf, top);
  float breath = .75 + .25 * sin(uTime * .9 + w.x * .02) * noise(vec2(w.x * .02, uTime * .4));
  // Glow from below and in cracks.
  float under = smoothstep(depth - 15., depth + 2., -p.y);
  float crack = smoothstep(.10, .0, abs(fbm3(w * .05 + 40.) - .5)) * smoothstep(-30., -48., p.y);
  col += (uPal[6] * (under * under * .9 + crack * .9)) * breath;
  col += uPal[7] * .25 * smoothstep(1.8, 0., abs(p.y + 1.5)) * (.4 + n);
  float a = aa(d);
  // Heat halo around icon and slab.
  vec2 h = vec2(max(abs(p.x) - c.half_w * .55, 0.), max(abs(p.y - c.icon_h * .35) - c.icon_h * .4, 0.));
  float haze = exp(-dot(h, h) * .006) * .07 + exp(-max(-d, 0.) * .11) * .20 * smoothstep(-20., -50., p.y);
  vec3 halo = uPal[6] * haze * breath * uFx * (.75 + .5 * noise(vec2(p.x * .06, p.y * .05 - uTime * .8)));
  return vec4(col * a + halo * (1. - a), a);
}
