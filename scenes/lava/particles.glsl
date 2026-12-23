#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  bool ash = hash(id + .5) > .72;
  float t = life(id, ash ? 22. : 5. + 5. * hash(id), h);
  turn = h.w * 6.3;
  if (ash) {
    pos = vec2(h.x * 1.2 - .1 + t * .12 + .02 * sin(t * 9. + h.y * 6.), 1.05 - t * 1.15);
    size = 1.5 + 2.5 * h.z;
    turn += t * 5.;
    tint = vec4(uPal[2] * 1.6, .55 * smoothstep(0., .1, t));
    tint.rgb *= tint.a;
    info = vec4(1);
  } else {
    // Sparks: from the river, some from under the icon ledges.
    vec4 ic = iconAt(h.w);
    bool led = h.z < .22 && ic.x > -1.;
    vec2 from = led ? vec2(ic.x + (h.x - .5) * ic.z * 2., ic.y - .045) : vec2(h.x, .02 + .3 * h.y);
    float e = 1. - pow(1. - t, 1.6);
    pos = from + vec2(.05 * sin(t * 6. + h.y * 20.) * t + (noise(vec2(id, uTime * .5)) - .5) * .09 * t, (led ? .16 : .55) * e * (.5 + h.w));
    size = (1.4 + 3.2 * h.y * h.y) * (led ? .7 : 1.) * (1. - t * .6);
    float f = smoothstep(0., .08, t) * pow(1. - t, 1.4) * (.55 + .45 * noise(vec2(id * 3., uTime * 9.)));
    tint = vec4(mix(uPal[6], uPal[7], h.x) * f * 2.2, 0.);
    info = vec4(0);
  }
  pos = aroundMouse(pos, .05);
}
#else
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  float r = length(q);
  if (info.x > .5) return tint * smoothstep(1., .4, r + .3 * sin(atan(q.y, q.x) * 3.));
  return vec4(tint.rgb * (smoothstep(.45, .1, r) + .35 * exp(-r * r * 5.)), 0.) * step(r, 1.);
}
#endif
