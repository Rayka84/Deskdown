#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  float kind = hash(id + .7);
  turn = 0.;
  if (kind < .42) {
    // Bubbles. Most of them slip out beside an icon and rise past it.
    float t = life(id, 9. + 7. * hash(id), h);
    vec4 ic = iconAt(h.z);
    bool own = h.w < .75 && ic.x > -1.;
    float side = h.y < .5 ? -1. : 1.;
    vec2 from = own ? vec2(ic.x + side * ic.z * (.62 + .5 * h.x), ic.y - .03) : vec2(h.x, -.05);
    float rise = (own ? .42 : 1.1) * (t * .55 + t * t * .45);
    pos = from + vec2((.010 * sin(t * 26. + h.x * 9.) + side * .02 * t) * (own ? 1. : 1.5) / uAspect * 1.6, rise);
    size = (2. + 5.5 * h.x * h.x) * (.7 + .5 * t);
    tint = vec4(mix(uPal[3], vec3(1), .3) * smoothstep(0., .06, t) * smoothstep(1., .8, t), 0.);
    info = vec4(0);
  } else {
    // Plankton.
    float t = life(id, 14. + 9. * hash(id), h);
    pos = h.xy + .05 * vec2(noise(vec2(id, uTime * .1)) - .5, noise(vec2(id + 9., uTime * .1)) - .5) * 2. + vec2(0., -.03 * t);
    size = 1.2 + 3.2 * h.w * h.w;
    float blink = mix(.25, pow(.5 + .5 * sin(uTime * (.6 + h.z) + id), 3.), .3 + .7 * uNight);
    tint = vec4(mix(uPal[7], uPal[3], h.z) * sin(t * PI) * blink * (.5 + .8 * uNight), 0.);
    info = vec4(1);
  }
  pos = aroundMouse(pos, .06);
}
#else
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  float r = length(q);
  if (info.x > .5) return vec4(tint.rgb * exp(-r * r * 6.) * step(r, 1.), 0.);
  float ring = smoothstep(.62, .92, r) * smoothstep(1., .92, r);
  float spot = exp(-dot(q - vec2(-.35, .4), q - vec2(-.35, .4)) * 22.);
  return vec4(tint.rgb * (ring * .7 + spot * 1.1 + .05) * step(r, 1.), 0.);
}
#endif
