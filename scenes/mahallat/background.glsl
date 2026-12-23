vec3 scene(vec2 uv, vec2 p) {
  vec2 sun = vec2(-.07 * uAspect, .27);
  vec2 d = p - sun; float r = length(d);
  vec3 col = mix(uPal[1], uPal[0], smoothstep(-.12, .48, p.y));
  float R = mix(.044, .040, uNight);
  col += mix(vec3(1., .88, .62) * .8, uPal[2] * .9, uNight) * (exp(-r * 5.) * .45 + exp(-r * 16.) * .5);
  float moonShade = 1. - .92 * smoothstep(R, R * .72, length(d - vec2(R * .55, R * .28)));
  col = mix(col, mix(vec3(1.6, 1.45, 1.15), vec3(1., .95, .82) * (moonShade * 1.1 + .05), uNight), smoothstep(R, R - .003, r) * mix(1., .25 + .75 * moonShade, uNight));
  vec2 g = p * 66., id = floor(g), h = hash2(id);
  col += uNight * smoothstep(.09, 0., length(fract(g) - .2 - h * .6)) * step(.80, hash(id + 5.)) * smoothstep(-.02, .25, p.y) * (.5 + .5 * sin(uTime * (1. + h.x * 2.) + h.y * 30.));
  // Fair-weather cloud.
  vec2 q = vec2(p.x * 1.7 + uTime * .009, p.y * 4.2);
  float c = fbm(q + fbm3(q * 1.6 + uTime * .01) * .9), cu = fbm(q + vec2(.05, .16) + fbm3(q * 1.6 + uTime * .01) * .9);
  col = mix(col, mix(uPal[2], mix(vec3(1.05), uPal[2] * 1.4, uNight), sat(.55 + (c - cu) * 4.)), smoothstep(.50, .74, c) * .85 * smoothstep(-.06, .2, p.y));
  vec3 light = mix(vec3(1.10, 1.03, .95), vec3(.22, .24, .44), uNight);

  vec2 a = uv + uMouse * .003;
  vec4 f = art(uArt0, a);
  over(col, vec4(mix(f.rgb * light, mix(uPal[1], uPal[2], .6), .26 + .35 * smoothstep(.02, -.14, p.y)), f.a), vec3(1));
  col += f.a * rim(uArt0, a, vec2(-.003, .003)) * uPal[1] * .25;
  // Cloud shadows travel over the plain.
  float shade = mix(1., .72, smoothstep(.45, .7, fbm3(vec2(p.x * 1.6 + uTime * .03, p.y * 5.))) * (1. - uNight));

  // Wind runs through the fields in waves.
  float low = smoothstep(.38, .1, uv.y);
  float gust = noise(vec2(uv.x * 5. - uTime * .45, uv.y * 8.));
  vec2 sway = vec2((.0010 + .0016 * gust) * sin(uTime * 1.3 + uv.x * 60. + uv.y * 90.) * low, 0.);
  a = uv + uMouse * .007 + sway * .7;
  vec4 m = art(uArt1, a);
  over(col, m, light * shade);
  col += m.a * rim(uArt1, a, vec2(-.0025, .003)) * mix(vec3(1., .9, .7), uPal[2], uNight) * .28;
  col += m.a * gust * gust * low * mix(vec3(1., .9, .6), uPal[2], uNight) * .07;
  float fl = .85 + .15 * noise(vec2(uTime * 4., floor(uv.x * 22.)));
  col += emit(uGlow, a) * m.a * fl * (.06 + 1.25 * uNight);

  // The warm spring: domes of water, rings and steam.
  vec4 s = uSpots[0];
  vec2 e = (uv + uMouse * .007 - s.xy) / s.zw;
  float er = length(e);
  if (er < 1.) {
    vec2 w = e * vec2(3.4, 2.0);
    vec2 wv = vec2(fbm3(w * 1.6 + uTime * .3), fbm3(w * 1.6 - uTime * .25 + 5.)) - .5;
    vec3 wat = mix(uPal[6] * 1.15, uPal[6] * .35, smoothstep(1., .1, er + wv.x * .3));
    wat = mix(wat, mix(uPal[1], uPal[0], .4), .30 + .35 * smoothstep(-.4, .9, e.y));
    float boil = 0.;
    for (float i = 0.; i < 5.; i++) {
      vec2 o = (hash2(vec2(i, 21.)) - .5) * vec2(1.25, .95);
      float t = fract(uTime * (.55 + .12 * i) + hash(i));
      float l = length((e - o) * vec2(1.6, 1.));
      boil += smoothstep(.17, .0, l) * (.6 + .4 * sin(uTime * 5. + i * 2.)) + smoothstep(.035, .0, abs(l - t * .55)) * (1. - t) * .8;
    }
    vec2 cl = (uv - uClick.xy) * vec2(uAspect, 2.6);
    boil += smoothstep(.012, 0., abs(length(cl) - uClick.z * .13)) * exp(-uClick.z * 1.6) * 1.4;
    wat += mix(vec3(1.), uPal[6] * 1.6, uNight * .75) * (boil * .42 + smoothstep(.62, .9, fbm3(w * vec2(3., 6.) + wv * 4.)) * .2);
    col = mix(col, wat, smoothstep(1., .96, er));
  }
  vec2 st = vec2((uv.x - s.x) / s.z, (uv.y - s.y) / .30);
  if (st.y > -.05 && st.y < 1. && abs(st.x) < 1.6) {
    float n = fbm(vec2(st.x * 2.1 + .5 * sin(st.y * 5. - uTime * .4), st.y * 3.2 - uTime * .22));
    col = mix(col, mix(vec3(1.), uPal[2] * 1.7, uNight), smoothstep(.40, .82, n) * smoothstep(1.3, .2, abs(st.x)) * smoothstep(-.05, .1, st.y) * smoothstep(1., .15, st.y) * .62);
  }
  a = uv + uMouse * .012 + sway * smoothstep(.16, .05, uv.y) * 1.6;
  vec4 n = art(uArt2, a);
  over(col, n, light * 1.02);
  col += n.a * rim(uArt2, a, vec2(-.0025, .003)) * mix(vec3(1., .9, .7), uPal[2], uNight) * .25;
  col += emit(uGlow, a) * n.a * fl * (.07 + 1.15 * uNight);
  return col + textureLod(uGlow, a, 5.).rgb * uNight * .16;
}
