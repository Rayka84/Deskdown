#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  float k = hash(id + .6);
  if (k > .80) {
    // Pollen by day, fireflies by night.
    float t = life(id, 12. + 8. * k, h);
    pos = vec2(h.x, .03 + .38 * h.y * h.y) + .12 * vec2(noise(vec2(id, uTime * .11)) - .5, noise(vec2(id + 7., uTime * .11)) - .5);
    size = 2.5 + 4. * h.z;
    turn = 0.;
    tint = vec4(uPal[7] * sin(t * PI) * mix(.35, pow(.5 + .5 * sin(uTime * 1.5 + id * 3.), 3.) * 1.3, uNight), 0.);
    info = vec4(1);
  } else {
    float near = pow(hash(id + .2), 3.);
    float t = life(id, mix(21., 10., near) * (.8 + .4 * hash(id)), h);
    float wind = .5 + .5 * noise(vec2(uTime * .07, 4.));
    pos = vec2(-.25 + h.x * 1.25 + t * wind * .5 + .018 * sin(t * 16. + h.z * 6.), 1.04 - t * 1.09 + .012 * sin(t * 13. + h.y * 6.));
    size = mix(3.6, 10., near) * (.7 + .5 * h.w);
    turn = t * 13. * (h.w - .5) + id;
    float a = smoothstep(0., .05, t) * smoothstep(1., .94, t) * .92;
    vec3 c = h.w < .45 ? uPal[4] : h.w < .8 ? uPal[5] : vec3(.95, .9, .86) * (1. - .6 * uNight);
    tint = vec4(c * a, a);
    info = vec4(0., cos(t * 19. + h.y * 9.), 0., 0.);
  }
  pos = aroundMouse(pos, .07);
}
#else
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  if (info.x > .5) { float r = length(q); return vec4(tint.rgb * (exp(-r * r * 24.) * 1.4 + exp(-r * r * 5.) * .25) * step(r, 1.), 0.); }
  // The narrow, spoon-shaped petal of a chrysanthemum.
  q.x /= max(abs(info.y), .25);
  q.x += q.y * q.y * .25 - .1;
  float wd = .34 * sqrt(sat(q.y + 1.)) * sqrt(sat(1. - q.y)) * (1. + .45 * q.y);
  return tint * smoothstep(wd, wd - .12, abs(q.x)) * vec4(vec3(.72 + .3 * q.y + .25 * smoothstep(.12, 0., abs(q.x))), 1.);
}
#endif
