#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  float t = life(id, 11. + 12. * hash(id), h);
  bool coin = h.z > .5;
  pos = vec2(h.x + .05 * sin(uTime * .25 + id) + t * .05, h.y * 1.1 - .1 + t * .12);
  float spin = uTime * (1.2 + h.w * 2.) + id;
  size = coin ? 4. + 5. * h.w : 1.5 + 3. * h.w;
  turn = sin(uTime * .4 + id) * .5;
  tint = vec4(mix(uPal[2], vec3(1., .95, .8), .3) * sin(t * PI) * (coin ? 1.1 : .8), 0.);
  info = vec4(coin ? 1. : 0., cos(spin), pow(abs(cos(spin)), 10.), 0.);
  pos = aroundMouse(pos, .05);
}
#else
// Coins of light: thin discs turning in the air.
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  if (info.x < .5) { float r = length(q); return vec4(tint.rgb * exp(-r * r * 6.) * step(r, 1.), 0.); }
  float r = length(vec2(q.x / max(abs(info.y), .12), q.y) * 1.7);
  float ring = smoothstep(.16, .0, abs(r - .85)) + smoothstep(.85, .2, r) * .35;
  return vec4(tint.rgb * (ring * (.6 + 1.6 * info.z) + exp(-dot(q, q) * 5.) * .28), 0.) * smoothstep(1., .8, length(q));
}
#endif
