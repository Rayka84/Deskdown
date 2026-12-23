#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  bool spore = hash(id + .8) > .5;
  float t = life(id, (spore ? 14. : 24.) * (.7 + .6 * hash(id)), h);
  vec2 drift = vec2(noise(vec2(id, uTime * .06)) - .5, noise(vec2(id + 9., uTime * .06)) - .5);
  turn = 0.;
  if (spore) {
    // Rising from the plants.
    float x = h.x < .42 ? h.x * .7 : .64 + (h.x - .42) * .62;
    pos = vec2(x, .02 + .07 * h.y + t * .42 * (.4 + h.z)) + drift * .10;
    size = 2. + 4. * h.w * h.w;
    vec3 k = h.w < .5 ? uPal[6] : uPal[7];
    tint = vec4(mix(k, vec3(1), .25) * sin(t * PI) * (.45 + .6 * uNight) * (.6 + .4 * sin(uTime * 1.5 + id)), 0.);
  } else {
    pos = vec2(h.x + t * .10 - .05, h.y) + drift * .08;
    size = 1. + 2. * h.w;
    tint = vec4(mix(uPal[1], vec3(.9, .9, 1.1), .4) * sin(t * PI) * .32, 0.);
  }
  info = vec4(0);
  pos = aroundMouse(pos, .05);
}
#else
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  float r = length(q);
  return vec4(tint.rgb * (exp(-r * r * 22.) * 1.2 + exp(-r * r * 4.) * .3) * step(r, 1.), 0.);
}
#endif
