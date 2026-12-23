#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  float near = pow(hash(id + .3), 3.);
  float t = life(id, mix(26., 9., near) * (.8 + .4 * hash(id)), h);
  float gust = (noise(vec2(uTime * .06, 2.)) - .4) * .5;
  pos = vec2(h.x * 1.5 - .25 + gust * t * (.3 + near) + .018 * sin(uTime * (.4 + h.y) + id), 1.04 - t * 1.1);
  size = mix(1.1, 7., near) * (.7 + .6 * h.z);
  turn = uTime * (h.w - .5) + id;
  float a = mix(.85, .38, near);
  tint = vec4(uPal[4] * a, a) * smoothstep(1., .93, t);
  info = vec4(near);
  pos = aroundMouse(pos, .05);
}
#else
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  float r = length(q);
  return tint * smoothstep(1., mix(.3, -.1, info.x), r);
}
#endif
