vec3 aurora(vec2 p) {
  vec3 sum = vec3(0);
  for (float i = 0.; i < 4.; i++) {
    // Each curtain is a wandering line; light rises from it in fine rays.
    float x = p.x * (.9 + i * .25) + i * 3.1;
    float base = -.02 + i * .075 + .16 * (fbm3(vec2(x * .8 + uTime * .013, uTime * .017 + i * 7.)) - .5) * 2. + .02 * sin(x * 5. + uTime * .1);
    float y = p.y - base;
    float ray = noise(vec2(x * 24. + 6. * fbm3(vec2(x * 2., uTime * .05)), uTime * .13 + i)) * .6 + noise(vec2(x * 61. + i, uTime * .2)) * .4;
    float fold = .35 + .65 * smoothstep(.25, .75, fbm3(vec2(x * 1.6 - uTime * .03, i * 3. + uTime * .02)));
    float v = smoothstep(-.012, .012, y) * exp(-max(y, 0.) * (6.5 - ray * 3.5));
    sum += mix(uPal[2], uPal[3], sat(y * 4.2 + i * .12 - .05)) * v * fold * (.25 + ray * .95) * (1. - i * .17);
  }
  return sum;
}
vec3 sky(vec2 p) {
  vec3 col = mix(uPal[1], uPal[0], smoothstep(-.16, .42, p.y));
  float veil = fbm(vec2(p.x * 1.3 + uTime * .006, p.y * 5.));
  col = mix(col, uPal[4], smoothstep(.45, .9, veil) * (.42 - .40 * uNight));
  vec2 g = p * 58., id = floor(g), h = hash2(id);
  float st = smoothstep(.085, 0., length(fract(g) - .2 - h * .6)) * step(.80, hash(id + 5.));
  col += st * uNight * (.35 + .65 * sin(uTime * (1. + h.x) + h.y * 30.) * .5 + .3) * vec3(.85, .95, 1.2) * smoothstep(-.1, .15, p.y);
  return col + aurora(p) * (.16 + .74 * uNight) * smoothstep(-.18, .02, p.y);
}
vec3 view(vec2 uv, vec2 p) {
  vec3 col = sky(p);
  vec2 a = uv + uMouse * .004;
  vec4 m = art(uArt0, a);
  vec3 au = (uPal[2] * .7 + uPal[3] * .3) * uNight * .30;
  vec3 light = mix(vec3(1.0, .99, 1.02), vec3(.13, .20, .38), uNight) + au * smoothstep(-.1, .3, p.y);
  float mist = smoothstep(.03, -.17, p.y) * .55;
  over(col, vec4(mix(m.rgb * light, uPal[1] * .9, mist), m.a), vec3(1));
  col += m.a * rim(uArt0, a, vec2(-.002, .003)) * uPal[4] * .25;
  return col;
}
vec3 scene(vec2 uv, vec2 p) {
  float hz = .348;
  vec3 col;
  if (uv.y > hz) col = view(uv, p);
  else {
    // Frozen lake: black ice, white cracks, drifts of snow, the sky mirrored in it.
    float z = .10 / (hz - uv.y + .012);
    vec2 g = vec2((p.x + uMouse.x * .01) * z * 2.2, z * 2.2);
    float rough = fbm3(g * 2.);
    vec2 r = vec2(uv.x + (rough - .5) * .02, 2. * hz - uv.y * (.92) - .02 + (rough - .5) * .05);
    vec3 mir = view(r, vec2((r.x - .5) * uAspect, r.y - .5));
    float fres = mix(.38, .85, smoothstep(.35, .0, hz - uv.y));
    vec3 ice = mix(uPal[6], uPal[7], .16 + .42 * smoothstep(.35, .8, fbm(g * 1.1)));
    col = mix(ice, mir, fres * .8);
    vec2 cw = g + (vec2(fbm3(g * 2.5), fbm3(g * 2.5 + 7.)) - .5) * .7;
    vec3 v1 = worley(cw * .9, 0.), v2 = worley(cw * 2.6 + 9., 0.);
    float fade = smoothstep(9., 2., z);
    float cr = smoothstep(.045, .0, v1.y - v1.x) + smoothstep(.035, .0, v2.y - v2.x) * .4 * smoothstep(.45, .7, fbm3(g * .8));
    col += uPal[7] * cr * fade * .75 + uPal[4] * smoothstep(.012, .0, v1.y - v1.x) * fade * .5;
    // Cracks glow deep below the surface.
    col += uPal[7] * smoothstep(.16, .0, v1.y - v1.x) * fade * .14;
    float snow = smoothstep(.53, .68, fbm(g * vec2(.55, 1.5) + 20.) + .05 * fade);
    float wind = fbm3(vec2(g.x * .9 - uTime * .22, g.y * 3.));
    vec3 sn = mix(uPal[5], uPal[4], .45 + .5 * fbm3(g * 4.)) * (.92 - .22 * uNight);
    col = mix(col, sn, snow * .85);
    col = mix(col, uPal[4], smoothstep(.55, .9, wind) * .30);
    col = mix(col, uPal[1], smoothstep(.05, 0., hz - uv.y) * .55);
    vec2 cl = (uv - uClick.xy) * vec2(uAspect, 2.4);
    float ang = atan(cl.y, cl.x), L = length(cl);
    col += uPal[7] * smoothstep(.004, 0., abs(L * (sin(ang * 4. + noise(vec2(L * 40., 1.)) * 2.)))) * step(L, .16 * sat(uClick.z * 4.)) * exp(-uClick.z * .8);
  }
  col += uPal[1] * exp(-abs(uv.y - hz) * 26.) * .16;
  vec2 a = uv + uMouse * .012;
  vec4 n = art(uArt1, a);
  over(col, n, mix(vec3(.98, 1., 1.03), vec3(.24, .36, .58), uNight) + uPal[2] * uNight * .12);
  col += n.a * rim(uArt1, a, vec2(-.002, .005)) * mix(uPal[4], uPal[2], uNight * .6) * .4;
  return col;
}
