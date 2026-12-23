// The whole cave breathes together, each spot slightly out of step.
float breath(vec2 q) { return .72 + .28 * sin(uTime * .75 + noise(q * 2.) * 4.); }

vec3 cave(vec2 uv) {
  vec2 p = vec2((uv.x - .5) * uAspect, uv.y - .5);
  float r = length((p - vec2(.05, .02)) * vec2(.8, 1.1));
  vec3 col = mix(uPal[2], uPal[0], smoothstep(.0, .62, r));
  float hz = fbm(p * 3. + vec2(uTime * .015, -uTime * .008));
  col += mix(uPal[3], uPal[4], smoothstep(-.4, .4, p.x)) * .14 * hz * smoothstep(.7, .1, r);
  // Light shaft from a crack in the roof; strongest by day.
  float sx = p.x + (p.y - .5) * .22 - .05;
  float shaft = exp(-sx * sx * 90.) * (.6 + .4 * fbm3(vec2(sx * 26., uTime * .06))) + .5 * exp(-pow(sx - .16, 2.) * 400.);
  col += vec3(.9, .85, 1.) * shaft * (.5 - .38 * uNight) * smoothstep(-.4, .5, p.y);
  vec3 light = mix(vec3(1.15), vec3(.62, .6, .8), uNight);
  vec2 a = uv + uMouse * .003;
  over(col, art(uArt0, a), mix(uPal[2] * 2.6, light, .3));
  a = uv + uMouse * .007;
  vec4 m = art(uArt1, a);
  over(col, m, light);
  col += m.a * rim(uArt1, a, vec2(0., -.006)) * uPal[4] * .5;
  float b = breath(p);
  vec3 gl = emit(uGlow, a);
  col += gl * b * (.55 + .65 * uNight);
  col += textureLod(uGlow, uv, 5.).rgb * b * .22;
  // Glint running over crystal faces.
  return col + gl * smoothstep(.985, 1., sin(p.x * 3. + p.y * 5. - uTime * .35)) * 1.4;
}

vec3 scene(vec2 uv, vec2 p) {
  float shore = .335 + .01 * sin(p.x * 5.);
  vec3 col = cave(uv);
  if (uv.y < shore) {
    float z = (shore - uv.y) / shore;
    vec2 q = vec2(p.x / (.25 + z), 1. / (.12 + z) * 1.4);
    vec2 wv = vec2(fbm3(q * vec2(3., 4.) + uTime * .16), fbm3(q * vec2(3., 4.) - uTime * .13 + 8.)) - .5;
    vec3 refl = cave(vec2(uv.x + wv.x * .05 * (.3 + z), 2. * shore - uv.y + wv.y * .09 * (.3 + z)));
    vec3 body = mix(uPal[7] * .55, uPal[6], smoothstep(.0, .8, z));
    // Net of light on the bottom of the pool.
    float c = worley(q * 1.7 + wv * 1.6, 1.4).x;
    body += uPal[7] * pow(c, 3.) * .55 * smoothstep(0., .25, z) * breath(q);
    vec3 water = mix(refl * .8, body, .42 + .2 * z) + uPal[7] * smoothstep(.02, 0., z) * .5;
    vec2 cl = (uv - uClick.xy) * vec2(uAspect, 2.6);
    water += uPal[7] * smoothstep(.012, 0., abs(length(cl) - uClick.z * .16)) * exp(-uClick.z * 1.8);
    col = mix(water, col, texture(uArt1, uv + uMouse * .007).a);
  }
  float mist = fbm(vec2(p.x * 2.4 - uTime * .03, uv.y * 7.));
  col += mix(uPal[4], uPal[5], uv.x) * mist * .12 * exp(-abs(uv.y - shore) * 13.);
  vec2 a = uv + uMouse * .013;
  vec4 n = art(uArt2, a);
  over(col, n, mix(vec3(.95), vec3(.5, .48, .65), uNight));
  col += n.a * (emit(uGlow, a) * breath(p + 5.) * (.4 + .6 * uNight) + rim(uArt2, a, vec2(0., .006)) * uPal[4] * .35);
  return col;
}
