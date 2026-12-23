// Salvaged hull panels: brushed plate, rivets, a warning strip and one failing lamp per cell.
vec4 platform(vec2 p, vec2 w, Cell c) {
  float depth = 44.;
  // Chamfered ends, torn on some panels.
  float torn = smoothstep(.55, .7, noise(vec2(w.x * .03, w.y * .02))) * (fbm3(w * .12) - .3) * 14.;
  float y = min(-p.y + 1., p.y + depth);
  float d = min(min(c.end, y), (c.end + y) - 9.) - torn * smoothstep(20., 4., c.end);
  float a = aa(d);
  float brush = noise(vec2(w.x * .05, w.y * 1.6)) * .5 + noise(vec2(w.x * .4, w.y * 3.)) * .25;
  vec3 metal = mix(vec3(.135, .145, .18), vec3(.055, .055, .095), uNight);
  vec3 col = metal * (.72 + brush * .6) * mix(1.25, .7, sat(-p.y / depth));
  float grime = smoothstep(.45, .8, fbm3(w * vec2(.05, .025) + 4.));
  col = mix(col, vec3(.10, .045, .03), grime * .5);
  // Walkway on top.
  float top = smoothstep(-7.5, -6.5, p.y);
  float grip = step(.5, fract((w.x + p.y * 2.) / 7.));
  col = mix(col, metal * (2.1 + .7 * grip) , top);
  col += uPal[6] * .16 * smoothstep(1.3, .2, abs(p.y + 7.5));
  // Seams and rivets.
  float s = abs(abs(p.x) - c.half_w);
  col *= 1. - .75 * smoothstep(1.5, .4, s);
  vec2 rv = vec2(abs(abs(p.x) - c.half_w + 6.), min(abs(p.y + 13.), abs(p.y + 38.)));
  col += metal * 2.2 * smoothstep(2.1, 1.2, length(rv)) - metal * .8 * smoothstep(1., .0, abs(length(rv) - 2.4));
  // Hazard strip along the bottom.
  float strip = smoothstep(.8, .2, abs(p.y + 41.) - 1.6);
  col = mix(col, mix(vec3(.02), vec3(.55, .32, .06) * (1. - .55 * uNight), step(.5, fract((w.x + p.y) / 11.))), strip * .85 * (1. - grime * .6));
  float bad = step(.6, c.seed), blink = mix(.85 + .15 * sin(uTime + c.seed * 30.), step(.35, noise(vec2(uTime * 6., c.seed * 80.))), bad);
  vec3 lamp = bad > .5 ? vec3(1., .25, .12) : uPal[6];
  float ld = length((p - vec2(c.half_w - 14., -13.)) * vec2(.5, 1.));
  col += lamp * (smoothstep(2., 1.1, ld) * 1.1 + exp(-ld * .5) * .12) * blink;
  // Ion glow from the underside keeps it floating.
  float o = max(-d, 0.);
  vec3 halo = uPal[6] * exp(-o * .11) * smoothstep(-34., -52., p.y) * .22 * (.8 + .2 * sin(uTime * 2.1 + w.x * .05)) * (.4 + .6 * uFx) * smoothstep(-4., 24., c.end);
  col += uPal[6] * smoothstep(-38., -44., p.y) * .16;
  return vec4(col * a + halo * (1. - a), a);
}
