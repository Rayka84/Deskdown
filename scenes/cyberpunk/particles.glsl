#ifdef VERT
void particle(float id, out vec2 pos, out float size, out float turn, out vec4 tint, out vec4 info) {
  vec4 h;
  float kind = hash(id + .4);
  if (kind < .86) {
    float near = pow(hash(id + .1), 2.);
    float t = life(id, mix(1.3, .62, near), h);
    vec2 v = vec2(-.10, -1.);
    pos = vec2(h.x * 1.2, 1.06) + v * t * 1.15;
    size = mix(9., 30., near);
    turn = atan(-v.x * uAspect, -v.y) * -1.;
    float a = mix(.10, .24, near) * (.6 + .4 * uNight);
    tint = vec4(mix(uPal[7], vec3(.8, .9, 1.), .55) * a, 0.);
    info = vec4(0);
  } else {
    // Splashes: on the street, and on the frames above the icons.
    float t = life(id, .45 + .3 * hash(id), h);
    vec4 ic = iconAt(h.z);
    bool own = h.w < .5 && ic.x > -1.;
    pos = own ? vec2(ic.x + (h.x - .5) * ic.z * 2., ic.y + ic.w * 1.2) : vec2(h.x, .20 * h.y);
    pos.y += .004 * sin(t * PI);
    size = (own ? 3. : 3. + 5. * (.2 - pos.y) * 5.) * (.3 + t);
    turn = 0.;
    tint = vec4(mix(uPal[3], vec3(1), .5) * (1. - t) * .5, 0.);
    info = vec4(1);
  }
}
#else
vec4 sprite(vec2 q, vec4 tint, vec4 info) {
  if (info.x < .5) return vec4(tint.rgb * smoothstep(.055, .0, abs(q.x)) * smoothstep(1., .2, abs(q.y)), 0.);
  float r = length(q * vec2(1., 2.6));
  return vec4(tint.rgb * smoothstep(.22, .0, abs(r - .75)), 0.);
}
#endif
