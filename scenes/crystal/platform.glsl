// A cut crystal slab with shards growing out of its underside.
vec3 hue(float s) { return s < .333 ? uPal[3] : s < .666 ? uPal[4] : uPal[5]; }
vec4 platform(vec2 p, vec2 w, Cell c) {
  float along = w.x * .0021 + w.y * .0015;
  vec3 k = mix(hue(fract(along)), hue(fract(along + .333)), smoothstep(.7, 1., fract(fract(along) * 3.)));
  float breath_ = .7 + .3 * sin(uTime * .75 + w.x * .01);
  // Shards underneath: a row of downward spikes of different lengths.
  float cw = 17., id = floor(w.x / cw), fx = fract(w.x / cw) - .5;
  float len = (8. + 24. * hash(vec2(id, 3.))) * smoothstep(-2., 30., c.end);
  float shard = min((.5 - abs(fx)) * 2. * len - (-p.y - 40.), -p.y - 38.);
  float d = min(c.end + (p.y + 4.) * .35, min(-p.y + 2., p.y + 42.));
  float body = aa(max(d, min(shard, c.end)));
  vec2 fq = vec2(w.x * .021 + p.y * .012, w.x * .008 - p.y * .035);
  float facet = hash(floor(fq * 2.) + 3.) * .6 + hash(vec2(id, 8.)) * .15;
  vec3 deep = mix(uPal[0], k, .28 + .3 * facet) * (.4 + .5 * facet);
  vec3 col = mix(deep, behind(4.) * .5, .2) + k * smoothstep(-6., -44., p.y) * .25 * breath_;
  if (p.y < -39.) col = mix(uPal[0], k, .3 + .5 * step(fx, 0.)) * (.6 + .5 * breath_) + k * .4 * smoothstep(.06, 0., abs(fx));
  // Bright top plate and edges.
  float top = smoothstep(-8., -6., p.y + sin(w.x * .11) * .8);
  col = mix(col, mix(k, vec3(1.), .28) * (.45 + .3 * facet), top);
  col += mix(k, vec3(1), .5) * smoothstep(1.4, 0., abs(p.y + 7.)) * .5;
  col += mix(k, vec3(1), .6) * smoothstep(1.6, .2, abs(d)) * .5;
  col += k * smoothstep(1., .2, abs(fract((w.x + p.y * .7) / 44.) - .5) * 44.) * .16;
  vec2 h = vec2(max(-c.end, 0.), max(abs(p.y + 16.) - 24., 0.));
  vec3 halo = k * exp(-length(h) * .085) * .10 * breath_ * uFx;
  return vec4(col * body + halo * (1. - body), body);
}
