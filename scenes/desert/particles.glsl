#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  float near = hash(id + .2);
  float t = life(id, mix(13., 5., near) * (.8 + .5 * hash(id)), h);
  float gust = .7 + .6 * noise(vec2(uTime * .1, 1.));
  pos = vec2(-.1 + 1.25 * t * gust + (h.x - .5) * .7, .62 * h.y * h.y + .03 * sin(t * 9. + h.z * 6.) + .06 * t);
  size = 1. + 2.2 * near * h.w;
  turn = 0.;
  float a = sin(t * PI) * (.35 + .4 * h.z);
  // Fireflies of dust in torch light at night.
  tint = vec4(mix(uPal[3], uPal[2], .4) * a, a * .6);
  info = vec4(0);
  pos = aroundMouse(pos, .06);
}
#else
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  return tint * smoothstep(1., .1, length(q * vec2(.6, 1.8)));
}
#endif
