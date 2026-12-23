#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  // Dust that only shows where light falls: the window's beams and the lamp.
  float t = life(id, 15. + 14. * hash(id), h);
  vec2 q = vec2(noise(vec2(id, uTime * .045)) - .5, noise(vec2(id + 40., uTime * .045)) - .5);
  pos = h.xy + q * .16 + vec2(0., -.03 * t);
  vec2 b = (pos - uSpots[0].xy) * vec2(uAspect, 1.);
  float beam = smoothstep(.26, .06, abs(b.y - b.x * .55)) * step(b.x, .1) * exp(b.x * .8);
  float lamp = exp(-length((pos - uSpots[1].xy) * vec2(uAspect, 1.)) * 5.);
  size = 1.1 + 2.6 * h.w * h.w;
  turn = 0.;
  float tw = .55 + .45 * sin(uTime * (.7 + h.z) + id);
  tint = vec4((uPal[3] * beam * mix(.9, .25, uNight) + uPal[4] * (lamp * mix(.5, 1.6, uNight) + .05)) * sin(t * PI) * tw, 0.);
  info = vec4(0);
  pos = aroundMouse(pos, .05);
}
#else
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  float r = length(q);
  return vec4(tint.rgb * exp(-r * r * 5.) * step(r, 1.), 0.);
}
#endif
