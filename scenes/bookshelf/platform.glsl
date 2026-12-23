// The shelf board in front of the icon, with a brass holder for the label, like in a library.
vec4 platform(vec2 p, vec2 w, Cell c) {
  float y = -p.y;
  vec2 q = vec2(w.x * .030, w.y * .085);
  float r = fbm3(q * vec2(.6, 1.6) + vec2(0., 2.4 * fbm3(q * vec2(.5, .6) + 4.)));
  float g = .5 + .5 * sin(r * 34.);
  vec3 wood = mix(uPal[1], uPal[0], .28 + .34 * g + .22 * noise(vec2(w.x * .12, w.y * 1.4)));
  // Board, then an apron with a routed lower edge.
  float d = min(c.end, min(y + 1.5, 45. - y + 1.5 * cos(w.x * .1653)));
  float a = aa(d);
  vec3 col = wood * mix(.72, .50, smoothstep(12., 14., y));
  col = mix(col, wood * 1.5, smoothstep(7., 5.5, y));
  col += uPal[4] * .10 * smoothstep(1.3, .2, abs(y - 6.5)) * (1. + uNight);
  col *= 1. - .55 * smoothstep(2.2, .2, abs(y - 14.));
  col *= 1. - .4 * smoothstep(3., 0., 45. - y);
  // Brass frame around the label.
  vec2 lp = vec2(abs(p.x), abs(y - 25.));
  float f = box(vec2(p.x, y - 26.), vec2(c.half_w - 5., 16.5)) ;
  vec3 brass = mix(vec3(.62, .40, .13), vec3(.42, .22, .05), uNight) * (.7 + .5 * noise(vec2(w.x * .2, w.y * .9)) + .35 * smoothstep(1., -1., p.y + 26.));
  col = mix(col, vec3(.055, .032, .022) * mix(1., .6, uNight), smoothstep(.5, -.5, f + 1.8));
  col = mix(col, brass, smoothstep(.6, -.2, abs(f + .9) - 1.0));
  float screw = length(vec2(abs(p.x) - (c.half_w - 5.), y - 26.));
  col = mix(col, brass * 1.3, smoothstep(2.8, 2., screw));
  // Shadow behind the icon so that it stands inside a niche.
  float o = max(-d, 0.);
  float back_ = exp(-pow(abs(p.x) / (c.half_w * .9), 4.)) * smoothstep(c.icon_h + 20., c.icon_h - 6., p.y) * step(0., p.y + 1.5);
  vec4 res = vec4(col * a, a);
  float sh = back_ * .38 * (1. - a) + (1. - a) * .45 * smoothstep(14., 0., o) * step(y, 60.) * step(40., y);
  return res + vec4(uPal[4] * back_ * .035 * (1. - a) * (1. + uNight), sh);
}
