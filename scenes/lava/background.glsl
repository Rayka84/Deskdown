vec3 lava(vec2 q, float heat) {
  // Crust plates drift and stretch, hot melt shows between them.
  vec2 w = vec2(fbm3(q * 1.3 + uTime * .03), fbm3(q * 1.3 + 9. - uTime * .025));
  float n = fbm(q * 1.5 + w * 2.2);
  float veins = 1. - abs(fbm3(q * 2.6 + w * 3. + 4.) * 2. - 1.);
  float h = smoothstep(.32, .78, n) * .75 + pow(veins, 7.) * .8 + heat;
  vec3 c = mix(uPal[5] * .22, uPal[5], smoothstep(.0, .3, h));
  c = mix(c, uPal[6], smoothstep(.25, .75, h));
  c = mix(c, uPal[7] * 1.35, smoothstep(.75, 1.35, h));
  // Bubbles swell, burst and leave a bright ring.
  vec2 g = q * 2.4, id = floor(g), f = fract(g) - .5;
  float cyc = uTime * .16 + hash(id) * 9., t = fract(cyc);
  vec2 o = (hash2(id + floor(cyc) * 7.) - .5) * .5;
  float d = length(f - o), r = .12 * smoothstep(0., .7, t);
  float alive = step(.7, hash(id + floor(cyc) * 3.));
  c += alive * uPal[7] * (smoothstep(.05, 0., abs(d - r)) * step(t, .72) * .7
    + smoothstep(.06, 0., abs(d - .12 - (t - .72) * .6)) * step(.72, t) * (1. - t) * 3.5);
  return c;
}

vec3 scene(vec2 uv, vec2 p) {
  float hz = -.07;
  vec2 m = uMouse * .012;
  // Sky, lit from the crater.
  vec2 crater = vec2(.24 * uAspect * .8, .185) - m * .4;
  vec3 col = mix(uPal[1], uPal[0], smoothstep(-.1, .46, p.y));
  float glow = exp(-length((p - crater) * vec2(1., 1.3)) * 4.2);
  col += uPal[6] * glow * .55;
  vec2 sp = p * vec2(1.6, 2.6) + vec2(uTime * .012, 0.);
  float smoke = fbm(sp + fbm3(sp * 1.5 - uTime * .02) * 1.2);
  col = mix(col, uPal[2] + uPal[6] * glow * .8, smoothstep(.42, .82, smoke) * .8);
  // Eruption column leaning with the wind.
  float py = p.y - crater.y;
  float lean = crater.x + py * py * 1.3 + (fbm3(vec2(p.y * 4. - uTime * .09, 3.)) - .5) * .16 * sat(py * 5.);
  float plume = smoothstep(.035 + py * .55, 0., abs(p.x - lean)) * step(0., py);
  float body = fbm(vec2((p.x - lean) * 9., p.y * 6. - uTime * .16));
  col = mix(col, uPal[2] * 1.3 + uPal[6] * exp(-py * 9.) * (.5 + body) * 1.3, plume * smoothstep(.2, .6, body));

  // The volcano.
  float dx = abs(p.x - crater.x);
  float cone = crater.y + .012 - .34 * pow(max(dx - .038, 0.), .72) + (fbm3(vec2(p.x * 18., 2.)) - .5) * .035;
  float cd = cone - p.y;
  if (cd > 0.) {
    vec2 q = vec2(p.x * 14., p.y * 9.);
    float relief = fbm(q) - fbm(q + vec2(.35, .3));
    vec3 rock = uPal[3] * (.75 + relief * 3.) + uPal[6] * .16 * exp(-cd * 9.);
    // Streams of lava running down.
    float sx = p.x - crater.x + (fbm3(vec2(p.y * 11., 1.)) - .5) * .09 * sat(cd * 7.);
    float st = 0.;
    for (float i = 0.; i < 4.; i++) {
      float a = (i - 1.5) * .42 + sin(i * 7.) * .12;
      st += smoothstep(.009, .001, abs(sx - a * cd * 1.15)) * smoothstep(.40 - i * .06, .02, cd);
    }
    rock += mix(uPal[6], uPal[7], .35) * st * (.7 + .5 * noise(vec2(sx * 60., p.y * 30. + uTime * .7)));
    col = mix(rock, col, smoothstep(.30, -.2, p.y) * .0 + smoothstep(.05, -.12, p.y) * .35);
  }
  // Ridges in between, each layer nearer and darker.
  for (float i = 0.; i < 3.; i++) {
    float x = p.x + m.x * (i + 1.) + i * 3.7;
    float h = hz - .01 + (.13 - i * .028) * ridged(vec2(x * (1.6 + i * .7), i * 5. + 1.)) * (.45 + .75 * smoothstep(.0, .6, abs(p.x) / uAspect * 2.));
    if (p.y < h) {
      vec2 q = vec2(x, p.y) * (13. + i * 7.);
      float relief = fbm(q) - fbm(q + vec2(.3, .34));
      col = mix(uPal[3], uPal[4], .25 + i * .35) * (.8 + relief * 3.2) + uPal[6] * .13 * smoothstep(.07, 0., p.y - hz + .02);
    }
  }
  // Ground in perspective with the lava river.
  if (p.y < hz) {
    float z = .30 / (hz - p.y + .018);
    vec2 g = vec2((p.x + m.x * 3.) * z * 1.3, z);
    float mid = 1.1 * sin(z * .42 + .7) + .35 * sin(z * 1.1) - .1 + .12 * uAspect * smoothstep(3., 12., z) * 6.;
    float edge = abs(g.x - mid) - (.62 + .12 * z) - (fbm(g * vec2(1.4, 1.1)) - .5) * 1.0;
    vec2 q = g * 5.5;
    float relief = max((fbm(q) - fbm(q + vec2(.22, .26))) + .35 * (fbm3(q * 5.) - fbm3(q * 5. + .4)), -.16);
    float lit = exp(-max(edge, 0.) * 2.6);
    vec3 rock = uPal[4] * (.62 + relief * 3.4) + uPal[6] * lit * lit * (.32 + relief * 1.8);
    vec3 wo = worley(g * 2.6 + (vec2(fbm3(g * 5.), fbm3(g * 5. + 9.)) - .5) * .5, 0.);
    float crack = smoothstep(.05 * min(1., z * .5), .0, wo.y - wo.x) * smoothstep(1.1, .0, edge) * smoothstep(.3, .6, noise(g * 1.5 + 3.));
    rock += uPal[6] * crack * .9;
    vec3 melt = lava(vec2(g.x - mid * .6, g.y * .75 + uTime * .05), .15 * smoothstep(4., 9., z) + .5 * smoothstep(-.1, .0, edge));
    vec3 gr = mix(melt, rock, smoothstep(-.02, .03, edge));
    col = mix(gr, uPal[1] * .55 + uPal[6] * .22, smoothstep(4., 17., z) * .75);
  }
  // Heat haze over the river, basalt in front.
  col += uPal[6] * .08 * exp(-abs(p.y - hz) * 14.);
  vec2 a = uv + uMouse * vec2(-.008, -.004);
  vec4 b = art(uArt0, a);
  float r = rim(uArt0, a, normalize(vec2(-sign(p.x), .7)) * .004);
  float flick = .8 + .2 * noise(vec2(uTime * 1.6, 3.));
  over(col, b, mix(vec3(1.5, 1.05, .95), vec3(.42, .24, .26), uNight));
  col += uPal[6] * b.a * flick * (r * .75 + .10 * smoothstep(.45, -.1, uv.y) * smoothstep(.5, .15, abs(uv.x - .5)));
  return col;
}
