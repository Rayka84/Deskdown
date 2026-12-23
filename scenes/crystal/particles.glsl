#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  float t = life(id, 9. + 9. * hash(id), h);
  pos = vec2(h.x, h.y * .95) + vec2(noise(vec2(id, uTime * .07)) - .5, noise(vec2(id + 50., uTime * .07)) - .5) * .12 + vec2(0., t * .05);
  float star = step(.8, h.z);
  size = mix(1.5 + 2.5 * h.w, 7. + 11. * h.w, star);
  turn = 0.;
  float tw = pow(.5 + .5 * sin(uTime * (1. + 2. * h.w) + id), mix(1., 8., star));
  vec3 k = h.w < .33 ? uPal[3] : h.w < .66 ? uPal[4] : uPal[5];
  tint = vec4(mix(k, vec3(1), .35) * sin(t * PI) * tw * .9, 0.);
  info = vec4(star);
  pos = aroundMouse(pos, .04);
}
#else
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  float r = length(q);
  float star = (exp(-abs(q.x) * 26.) * (1. - abs(q.y)) + exp(-abs(q.y) * 26.) * (1. - abs(q.x))) * smoothstep(1., .2, r) + exp(-r * r * 40.);
  return vec4(tint.rgb * mix(exp(-r * r * 6.) * step(r, 1.), star, info.x), 0.);
}
#endif
