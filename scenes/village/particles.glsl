#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  float k = hash(id + .9);
  turn = 0.; info = vec4(0);
  if (k < .30) {
    // Bubbles and sparks from the cauldron.
    float t = life(id, 3.5 + 3. * h.x, h);
    vec4 s = uSpots[4];
    pos = s.xy + vec2((h.x - .5) * .05 + .02 * sin(t * 8. + h.y * 6.) * t + .03 * t * t, t * .30 * (.4 + h.z));
    size = (2. + 5. * h.w) * (.5 + t * .6);
    tint = vec4(uPal[5] * (1. - t) * smoothstep(0., .1, t) * 1.1, 0.);
    info.x = step(.4, h.w);
  } else if (k < .65) {
    // Will-o'-the-wisps in the fog.
    float t = life(id, 13. + 8. * k, h);
    pos = vec2(h.x, .04 + .42 * h.y * h.y) + .16 * vec2(noise(vec2(id, uTime * .10)) - .5, noise(vec2(id + 9., uTime * .10)) - .5);
    size = 3. + 6. * h.z;
    tint = vec4(mix(uPal[6], uPal[5], step(.6, h.w)) * sin(t * PI) * (.35 + .65 * uNight) * (.6 + .4 * sin(uTime * 2. + id)), 0.);
  } else {
    // Dry leaves.
    float t = life(id, 12. + 6. * k, h);
    pos = vec2(1.1 - t * 1.0 - h.x * .7 + .3, .95 * h.y + .3 - t * .5 + .03 * sin(t * 15. + h.z * 6.));
    size = 3.5 + 3. * h.w;
    turn = t * 18. * (h.z - .5) + id;
    float a = sin(t * PI) * .8;
    tint = vec4(mix(vec3(.34, .10, .05), vec3(.42, .24, .07), h.w) * mix(1., .35, uNight) * a, a);
    info = vec4(2., cos(t * 23. + id), 0., 0.);
  }
  pos = aroundMouse(pos, .06);
}
#else
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  float r = length(q);
  if (info.x > 1.5) { q.x /= max(abs(info.y), .2); return tint * smoothstep(.1, -.05, length(vec2(abs(q.x) + .5, q.y)) - 1.02) * step(abs(q.y), .9); }
  if (info.x > .5) return vec4(tint.rgb * (smoothstep(.6, .9, r) * smoothstep(1., .9, r) + .7 * exp(-dot(q - vec2(-.3, .35), q - vec2(-.3, .35)) * 20.)), 0.);
  return vec4(tint.rgb * (exp(-r * r * 26.) * 1.5 + exp(-r * r * 5.) * .3) * step(r, 1.), 0.);
}
#endif
