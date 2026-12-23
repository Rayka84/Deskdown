// A witch's shelf: worn plank on iron brackets, hanging herbs, wax and a few embers of light.
vec4 platform(vec2 p, vec2 w, Cell c) {
  float wob = (fbm3(vec2(w.x * .03, w.y * .02)) - .5) * 4.;
  c.end += (hash(vec2(floor(w.y / 6.), 3.)) - .5) * 5.;
  float d = slab(p + vec2(0., wob), c, 42., 2.5);
  float a = aa(d);
  // Two boards, grain along their length, knots.
  float board = step(-23., p.y + wob);
  vec2 q = vec2(w.x * .022 + board * 5., (p.y + wob) * .30);
  float ring = fbm3(q * vec2(1., 1.6) + vec2(0., 2.2 * fbm3(q * .7 + 4.)));
  float gr = .5 + .5 * sin(ring * 42.);
  vec3 wood = mix(vec3(.10, .055, .04), vec3(.19, .11, .075), gr * .6 + .4 * noise(w * vec2(.3, 1.3)));
  wood = mix(wood, wood * vec3(.42, .38, .62), uNight * .75);
  vec3 col = wood * (.85 + .3 * board);
  col *= 1. - .8 * smoothstep(1.4, .3, abs(p.y + wob + 23.));
  float top = smoothstep(-8., -6.5, p.y + wob);
  col = mix(col, wood * 2.3 + .012, top);
  col += uPal[6] * .10 * smoothstep(1.5, .2, abs(p.y + wob + 7.));
  // Iron strap with nails between icons.
  float s = abs(abs(p.x) - c.half_w);
  float strap = smoothstep(4., 3.2, s) * step(p.y + wob, -7.);
  col = mix(col, vec3(.030, .028, .04) * (1. + .8 * smoothstep(3., 0., s)), strap);
  col += vec3(.12) * smoothstep(1.8, 1., length(vec2(s, min(abs(p.y + 14.), abs(p.y + 34.))))) * (1. - .5 * uNight);
  // Moss and glowing fungi at the free ends.
  float ends = smoothstep(22., 2., c.end + 8. * noise(w * .2));
  col = mix(col, uPal[5] * .10 + .01, ends * .55 * step(.4, noise(w * .35)));
  vec2 g = w / 7., gi = floor(g), gh = hash2(gi);
  float fr = length(fract(g) - .5) * 7.;
  float fungi = step(.55, gh.x) * ends;
  col += uPal[5] * smoothstep(2.1, 1.2, fr) * fungi * (.4 + .5 * uNight) * (.7 + .3 * sin(uTime + gh.y * 20.));
  vec4 res = vec4(col * a, a);
  // Bundles of herbs swinging below.
  float hx = floor(w.x / 19.), kind = hash(vec2(hx, 8.));
  if (kind > .45 && c.end > 6. && p.y < -38.) {
    float y = (-p.y - 41. - wob) , len = 12. + 18. * hash(vec2(hx, 2.));
    float sw = sin(uTime * (.6 + kind * .4) + hx) * .09;
    float x = (fract(w.x / 19.) - .5) * 19. - y * sw;
    float leaf = (1.2 + 3.8 * smoothstep(len * .3, len * .75, y) * smoothstep(len, len * .75, y)) * (.7 + .5 * abs(sin(y * 1.1)));
    float al = smoothstep(leaf + .5, leaf - .5, abs(x)) * step(0., y) * step(y, len);
    vec3 hc = mix(vec3(.05, .09, .045), kind > .75 ? uPal[2] * .5 : uPal[6] * .22, smoothstep(len * .3, len, y)) * mix(1., .5, uNight);
    res = mixOver(solid(hc, al), res);
  }
  vec3 halo = uPal[6] * exp(-max(-d, 0.) * .09) * .045 * uFx * (.4 + uNight) + uPal[5] * ends * 0.;
  return res + vec4(halo * (1. - res.a), 0.);
}
