#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  float k = hash(id + .6);
  if (k > .82) {
    // Fireflies over the water, night only.
    float t = life(id, 12. + 8. * k, h);
    pos = vec2(h.x, .10 + .42 * h.y) + .10 * vec2(noise(vec2(id, uTime * .12)) - .5, noise(vec2(id + 7., uTime * .12)) - .5);
    size = 5. + 4. * h.z;
    turn = 0.;
    tint = vec4(mix(uPal[7], vec3(.7, 1., .4), .4) * sin(t * PI) * pow(.5 + .5 * sin(uTime * 1.4 + id * 3.), 3.) * uNight, 0.);
    info = vec4(1);
  } else {
    float near = pow(hash(id + .2), 3.);
    float t = life(id, mix(19., 9., near) * (.8 + .4 * hash(id)), h);
    float wind = .55 + .5 * noise(vec2(uTime * .08, 4.));
    pos = vec2(1.18 - t * wind * 1.0 - h.x * .95 + .3, 1.04 - t * 1.08 + .02 * sin(t * 13. + h.y * 6.));
    pos.x += .022 * sin(t * 17. + h.z * 6.);
    size = mix(4., 11., near) * (.7 + .5 * h.w);
    turn = t * 14. * (h.w - .5) + id;
    float a = smoothstep(0., .05, t) * smoothstep(1., .94, t) * .95;
    vec3 c = mix(uPal[2], uPal[3], h.w * .55) * mix(1.05, .7, uNight);
    tint = vec4(c * a, a);
    info = vec4(0., cos(t * 21. + h.y * 9.), 0., 0.);
  }
  pos = aroundMouse(pos, .07);
}
#else
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  if (info.x > .5) { float r = length(q); return vec4(tint.rgb * (exp(-r * r * 30.) * 1.6 + exp(-r * r * 5.) * .22) * step(r, 1.), 0.); }
  // A petal with a notch, seen turning in the air.
  q.x /= max(abs(info.y), .22);
  float y = q.y * .5 + .5;
  float wd = .62 * sqrt(sat(y)) * sqrt(sat(1.05 - y * y)) ;
  float notch = smoothstep(.0, .12, length((q - vec2(0., .98)) * vec2(1., .8)) - .18);
  float a = smoothstep(wd, wd - .12, abs(q.x)) * step(0., y) * notch;
  return tint * a * vec4(vec3(.82 + .28 * y), 1.);
}
#endif
