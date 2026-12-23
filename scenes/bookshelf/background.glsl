// The case is generated from the icon grid: uGrid gives column centre, shelf height and pitch.
vec3 wood(vec2 q, float id) {
  float r = fbm3(q * vec2(1., 7.) + vec2(id * 9., 2.6 * fbm3(q * vec2(.8, 2.) + id)));
  float g = .5 + .5 * sin(r * 36.);
  return mix(uPal[1], uPal[0], .30 + .32 * g + .25 * noise(q * vec2(5., 90.)));
}
vec3 shade(float h) {
  return h < .24 ? uPal[5] : h < .44 ? uPal[6] : h < .64 ? uPal[7] : h < .78 ? uPal[0] * .8 : h < .9 ? mix(uPal[5], uPal[1], .6) : mix(uPal[0], uPal[3], .45);
}
// One spine. q: x across the book 0..1, y from the shelf in book heights.
vec3 spine(vec2 q, vec2 id, float thick) {
  float h = hash(id + 3.);
  vec3 c = shade(h) * (.75 + .5 * hash(id + 8.));
  c *= .82 + .3 * fbm3(vec2(q.x * 4. + id.x * 3., q.y * 9.));
  vec3 gold = mix(vec3(.75, .50, .18), vec3(.60, .32, .08), uNight);
  float style = hash(id + 11.);
  float b = 0.;
  if (style < .45) b = step(abs(q.y - .84), .012) + step(abs(q.y - .80), .006) + step(abs(q.y - .14), .012) + step(abs(q.y - .18), .006);
  else if (style < .75) { float k = abs(fract(q.y * 5. + .5) - .5); c *= 1. + .5 * smoothstep(.10, .02, k); b = step(abs(k - .13), .02) * .7; }
  // Title: a label with a few marks.
  float lab = step(abs(q.y - .62), .13) * step(abs(q.x - .5), .36);
  if (style > .3) { c = mix(c, style > .8 ? vec3(.62, .52, .36) * (1. - .55 * uNight) : c * .45, lab * .85); b += lab * step(.55, noise(vec2(id.x * 7. + q.y * 46., 2.))) * step(abs(q.x - .5), .22) * .8; }
  c = mix(c, gold, sat(b) * .75);
  // Rounded back.
  float x = q.x * 2. - 1.;
  c *= sqrt(max(1. - x * x * .92, 0.)) * 1.18 + .05 * thick;
  return c * smoothstep(1.0, .97, q.y);
}
vec3 view(vec2 q) {
  // Garden behind the glass: hills, a tree in the wind, sun haze or moon and rain.
  vec3 c = mix(uPal[3] * mix(1.05, .28, uNight), mix(vec3(.45, .68, .88), vec3(.02, .035, .10), uNight), smoothstep(-.3, 1., q.y));
  float m = length(q - vec2(.30, .42));
  c += mix(vec3(1., .9, .7) * .5, vec3(.6, .7, 1.) * .22, uNight) * exp(-m * 3.) + uNight * smoothstep(.155, .14, m) * vec3(.95, .95, .85) * (.7 + .4 * fbm3(q * 9.));
  float h1 = -.18 + .14 * fbm3(vec2(q.x * 2., 3.)), h2 = -.45 + .2 * fbm3(vec2(q.x * 3. + 5., 3.));
  c = mix(c, mix(vec3(.42, .56, .48), vec3(.035, .06, .12), uNight), smoothstep(.01, -.01, q.y - h1));
  float lf = fbm(q * 5. + vec2(.22 * sin(uTime * .5 + q.y * 3.), .1 * sin(uTime * .7)));
  c = mix(c, mix(vec3(.18, .36, .14), vec3(.015, .035, .05), uNight) * (.7 + lf), smoothstep(.50, .74, lf + smoothstep(.2, -1.1, q.x) * .32 - .12));
  return mix(c, mix(vec3(.25, .42, .20), vec3(.02, .04, .06), uNight) * (.6 + .8 * fbm3(q * 9.)), smoothstep(.01, -.01, q.y - h2));
}
vec3 scene(vec2 uv, vec2 p) {
  vec2 pc = uv + uMouse * .0015;
  vec2 cell = vec2((pc.x - uGrid.x) / uGrid.z + .5, (pc.y - uGrid.y) / uGrid.w);
  float cw = uGrid.z * uAspect, ch = uGrid.w;                     // cell size in screen heights
  float row = floor(cell.y), y = cell.y - row;                    // 0 on the shelf .. 1 at the next one
  vec4 win = uSpots[0];
  vec2 wq = (uv + uMouse * .004 - win.xy) / win.zw;
  float inWin = step(abs(wq.x), 1.3) * step(abs(wq.y), 1.12);

  // Back of the case.
  vec3 col = mix(uPal[2], uPal[1], .22 + .2 * noise(vec2(pc.x * 190., pc.y * 5.))) * .75;
  float top = .86;                                                // underside of the board above
  vec2 lampP = (uSpots[1].xy - .5) * vec2(uAspect, 1.);

  // Books: about five to a cell, with uneven widths. Icons push them aside.
  float dens = 5.;
  float bx = cell.x * dens, bi = floor(bx);
  float e0 = bi + (hash(vec2(bi, row)) - .5) * .55, e1 = bi + 1. + (hash(vec2(bi + 1., row)) - .5) * .55;
  if (bx < e0) { e1 = e0; bi -= 1.; e0 = bi + (hash(vec2(bi, row)) - .5) * .55; }
  else if (bx > e1) { e0 = e1; bi += 1.; e1 = bi + 1. + (hash(vec2(bi + 1., row)) - .5) * .55; }
  vec2 id = vec2(bi, row);
  float mid = ((e0 + e1) * .5 / dens - .5) * uGrid.z + uGrid.x;
  float free_ = 1. - smoothstep(.22, .42, texture(uMask, vec2(mid, uGrid.y + (row + .40) * uGrid.w)).r);
  float group = hash(vec2(floor(bi / 5.), row + 40.));
  float shadowTop = smoothstep(top, top - .42, y);
  if (group > .86) {
    // A lying stack.
    float gi = floor(bi / 5.), x = (bx - gi * 5.) / 5., k = floor(y / .125), n = 3. + floor(3. * hash(vec2(gi, row + 9.)));
    float ok = 1. - smoothstep(.22, .42, texture(uMask, vec2(((gi * 5. + 2.5) / dens - .5) * uGrid.z + uGrid.x, uGrid.y + (row + .4) * uGrid.w)).r);
    float in_ = (hash(vec2(gi + k, row)) - .5) * .14;
    if (k < n * ok && x > .07 + in_ && x < .95 + in_) {
      vec2 q = vec2(fract(y / .125), (x - .07 - in_) / .88);
      col = spine(vec2(q.x, q.y), vec2(gi * 3. + k, row + 70.), .3);
    } else if (y < (n * .125 + .2) * ok && abs(x - .5) < .13 && y > n * .125) {
      // Small vase on top.
      float v = (y - n * .125) / .2, r = .05 + .07 * sin(v * 2.6 + .5);
      if (abs(x - .5) < r) col = mix(uPal[7], vec3(.7), .25) * (1.2 - abs(x - .47) * 9.);
    }
  } else {
    float gap = step(.045, hash(id + 21.));
    float bh = (.52 + .32 * hash(id + 5.)) * gap * free_;
    // The first book after a gap leans over.
    float x = (bx - e0) / max(e1 - e0, .01);
    if (y < bh) col = spine(vec2(x, y / bh), id, 0.);
    else if (y < bh + .035 && bh > .1) col = mix(vec3(.62, .52, .38), vec3(.20, .14, .10), uNight) * (.7 + .3 * step(.5, fract(x * 9.)));
    col *= .55 + .45 * smoothstep(0., .09, min(x, 1. - x) + .02);
  }
  col *= (.40 + .60 * shadowTop) * (.55 + .45 * smoothstep(.0, .07, y));

  // Boards and uprights.
  if (y > top) {
    float t = (y - top) / (1. - top);
    col = wood(vec2(pc.x * 5., row * 3. + t * .16), row) * (.62 + .5 * smoothstep(.0, .5, t));
    col += uPal[0] * .35 * smoothstep(.10, .0, abs(t - .92));
    col *= 1. - .45 * smoothstep(.14, .0, t);
  }
  float up = cell.x - .0, span = 6., ux = (fract(up / span + .5) - .5) * span * cw / ch;
  if (abs(ux) < .085) {
    col = wood(vec2(pc.y * 5., ux * 1.2 + floor(up / span + .5)), 5.) * (.75 + .35 * smoothstep(.085, -.05, abs(ux)));
    col *= 1. - .35 * smoothstep(.02, .0, abs(abs(ux) - .045));
  } else col *= .72 + .28 * smoothstep(.085, .22, abs(ux));

  // Light: window from the right, lamp from the desk.
  float lamp = exp(-length((p - lampP) * vec2(1., 1.1)) * mix(2.6, 2.0, uNight)) * (.97 + .03 * noise(vec2(uTime * 5., 1.)));
  vec2 wp = (win.xy - .5) * vec2(uAspect, 1.);
  float day = exp(-length(p - wp) * 1.15);
  col *= mix(vec3(.62, .58, .56) + uPal[3] * day * 1.15, vec3(.34, .33, .46) + uPal[3] * day * .30, uNight) + uPal[4] * lamp * mix(.55, 2.7, uNight);

  if (inWin > .5) {
    vec2 q = wq; vec3 v = view(q);
    // Rain on the pane at night.
    vec2 g = vec2(q.x * 15., q.y * 5. + uTime * .13 * (1. + hash(floor(q.x * 15.))));
    vec2 gi = floor(g); float dr = length((fract(g) - .5 - (hash2(gi) - .5) * .5) * vec2(1., 2.4));
    v = mix(v, v * 1.6 + .05, smoothstep(.28, .12, dr) * step(.72, hash(gi + 3.)) * uNight);
    float a = texture(uArt0, uv + uMouse * .004).a;
    float hole = step(length(vec2(q.x, max(q.y - .52, 0.) * win.w / (win.z * uAspect))), 1.02) * step(-.84, q.y);
    col = mix(col, v, hole * (1. - a));
  }
  vec3 light = mix(vec3(1.02), vec3(.36, .35, .50), uNight) + uPal[4] * lamp * mix(.35, 1.9, uNight);
  vec2 a0 = uv + uMouse * .004;
  over(col, art(uArt0, a0), light);

  // Beams from the panes, slowly changing as clouds pass.
  vec2 b = p - wp;
  float bk = b.x * .62 + b.y;
  if (b.x < .12) {
    float s = (b.y - b.x * .55), w1 = smoothstep(.24, .10, abs(s)) * (.45 + .55 * smoothstep(.10, .5, abs(fract(s * 7.5 + .5) - .5) * 2.));
    float fall = smoothstep(.10, -.10, b.x) * exp(b.x * 1.1);
    float dust = .75 + .5 * fbm3(p * 5. + vec2(uTime * .03, -uTime * .02));
    col += uPal[3] * w1 * fall * dust * mix(.30, .07, uNight) * (.8 + .2 * sin(uTime * .1));
  }
  vec2 a = uv + uMouse * .009;
  vec4 n = art(uArt1, a);
  // Soft shadow of ladder and desk on the books.
  col *= 1. - .45 * texture(uArt1, a + vec2(.007, .010)).a * (1. - n.a);
  over(col, n, light);
  col += emit(uGlow, a) * (.10 + .95 * uNight) * max(n.a, .35);
  // Cone under the shade.
  vec2 c = p - lampP + uMouse * .009 * vec2(uAspect, 1.);
  col += uPal[4] * smoothstep(.0, -.06, c.y) * smoothstep(.10, .0, abs(c.x) - .07 + c.y * .7) * smoothstep(-.10, -.02, c.y) * mix(.05, .35, uNight);

  // A leaf of the open book turns from time to time.
  vec4 s = uSpots[2];
  vec2 q = (uv + uMouse * .009 - s.xy) * vec2(uAspect, 1.);
  float L = s.z * uAspect * .92, kf = floor(uTime / 6.), t = fract(uTime / 6.) * 6.;
  if (hash(kf + 2.) > .35 && t < 1.5) {
    float an = smoothstep(0., 1.5, t) * PI, cs = cos(an), sn = sin(an);
    float u = q.x / (abs(cs) < .04 ? .04 * sign(cs + 1e-4) : cs) / L;
    float lift = sn * L * .62 * u + .10 * L * sin(u * PI) * sn;
    float yy = (q.y - lift) / .019;
    if (u > 0. && u < 1. && abs(yy - .15) < 1.) col = mix(vec3(.95, .86, .68), vec3(.55, .42, .28), uNight * .6) * (.62 + .38 * abs(cs)) * (.9 + .1 * step(.4, fract(yy * 3.)));
  }
  return col;
}
