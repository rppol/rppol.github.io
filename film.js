// One canvas, drawn from the scroll position. Scenes are photo layers; between scenes the picture turns into its own pixels.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const span = (p, a, b) => clamp((p - a) / (b - a)), soft = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3;
const ramp = (p, a, b) => soft(span(p, a, b));
const FW = 32 / 9, DEPTH = 5;

const QUAD_V = `#version 300 es
in vec3 p; in vec2 t; out vec2 uv; void main(){ uv = t; gl_Position = vec4(p.xy, 0., p.z); }`;
const QUAD_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec4 tint, ring; uniform vec3 shape; uniform float alpha, light, solid, black, push;
void main(){
  vec2 u = uv + vec2(0., push); if (u.y < 0. || u.y > 1.) discard;
  vec4 c = solid > .5 ? tint : texture(s, u); if (solid < .5) { c.rgb = mix(c.rgb, c.rgb * tint.rgb, tint.a); }
  c.rgb *= light; float a = alpha;
  if (shape.z > 0.) { vec2 q = abs(uv - .5) * shape.xy - shape.xy * .5 + shape.z; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - shape.z; a *= 1. - smoothstep(-fwidth(d), fwidth(d), d); }
  if (ring.w > 0.) a *= 1. - smoothstep(ring.z, ring.z + ring.w, length((uv - ring.xy) * vec2(1.78, 1.)));
  if (black > .5) { vec2 e = smoothstep(vec2(0.), vec2(.06), uv) * smoothstep(vec2(0.), vec2(.06), 1. - uv); c.rgb = max(c.rgb - .018, 0.) * 1.018 * e.x * e.y; o = vec4(c.rgb * a, 0.); }
  else o = vec4(c.rgb, 1.) * c.a * a;
}`;
const DUST_V = `#version 300 es
in vec2 a, b; in vec3 ca, cb; in float r; uniform float t, time, size, swirl, asp; out vec4 c;
void main(){
  float k = smoothstep(r * .38, r * .38 + .62, t), h = sin(3.14159 * k);
  vec2 p = mix(a, b, k); float q = r * 5. + time * .2;
  vec2 f = vec2(sin(p.y * 3.1 + q) + .5 * sin(p.y * 7.3 - q * 1.7), cos(p.x * 2.7 + q * 1.3) + .5 * sin(p.x * 6.1 + q));
  p += f * vec2(1. / asp, 1.) * h * swirl * (.55 + .5 * fract(r * 733.));
  gl_Position = vec4(p, 0., 1.); gl_PointSize = size * (1. + h * (fract(r * 917.) * 1.1 - .35));
  c = vec4(mix(ca, cb, k) * (1. - h * .15), 1.);
}`;
const DUST_F = `#version 300 es
precision mediump float; in vec4 c; out vec4 o; uniform float alpha; void main(){ float d = length(gl_PointCoord - .5); o = vec4(c.rgb * alpha * smoothstep(.5, .32, d), 0.); }`;

export function film(canvas, sections, onFrame) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u, at: (n) => gl.getAttribLocation(p, n) };
  };
  const Q = program(QUAD_V, QUAD_F), D = program(DUST_V, DUST_F), small = Math.min(innerWidth, innerHeight) < 600, COUNT = small ? 18000 : 46000;
  gl.enable(gl.BLEND); gl.clearColor(0, 0, 0, 1);

  /* ---- pictures ---- */
  const pics = {}, aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const load = (name) => (pics[name] ??= (async () => {
    const blob = await (await fetch(`assets/film/${small ? "s/" : ""}${name}.webp`)).blob(), im = await createImageBitmap(blob, { premultiplyAlpha: "none" });
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    pics[name] = { tex, ratio: im.height / im.width }; im.close(); return pics[name];
  })());

  /* ---- quads ---- */
  const qv = gl.createVertexArray(), qb = gl.createBuffer(), data = new Float32Array(20);
  gl.bindVertexArray(qv); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, 80, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(Q.at("p")); gl.vertexAttribPointer(Q.at("p"), 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(Q.at("t")); gl.vertexAttribPointer(Q.at("t"), 2, gl.FLOAT, false, 20, 12);
  const view = { asp: 1, fit: 1, ox: 0, oy: 0, tx: 0, ty: 0, alpha: 1 };
  // x, y, z: centre in world units (a frame is 32/9 by 2). g: turn of the whole group.
  function quad(name, o = {}) {
    const pic = name && pics[name]; if (name && !pic?.tex) return;
    const { x = 0, y = 0, z = 0, w = 1, ry = 0, rz = 0, g = 0, alpha = 1, light = 1, tint, ring, round = 0, black = 0, push = 0 } = o, h = o.h ?? w * (pic ? pic.ratio : 1);
    const a = alpha * view.alpha; if (a < 0.003) return;
    const cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), cg = Math.cos(g), sg = Math.sin(g), k = view.fit;
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([i, j], n) => {
      const px = (i * w) / 2, py = (j * h) / 2, rx = px * cz - py * sz, yy = px * sz + py * cz + y;
      const X0 = rx * cy + x, Z0 = -rx * sy + z, X = X0 * cg + Z0 * sg, Z = -X0 * sg + Z0 * cg;
      const persp = 1 - Z / DEPTH, X2 = X + view.tx * Z + view.ox, Y2 = yy + view.ty * Z;
      data.set([(X2 * k) / view.asp, Y2 * k + view.oy * persp, persp, (i + 1) / 2, (1 - j) / 2], n * 5);
    });
    gl.useProgram(Q.p); gl.bindVertexArray(qv); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    if (pic) gl.bindTexture(gl.TEXTURE_2D, pic.tex);
    gl.uniform1f(Q.u.alpha, a); gl.uniform1f(Q.u.light, light); gl.uniform1f(Q.u.solid, name ? 0 : 1); gl.uniform1f(Q.u.black, black); gl.uniform1f(Q.u.push, push);
    gl.uniform4fv(Q.u.tint, tint ?? [1, 1, 1, 0]); gl.uniform4fv(Q.u.ring, ring ?? [0, 0, 0, 0]); gl.uniform3f(Q.u.shape, w, h, round);
    if (black) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const frame = (name, o = {}) => quad(name, { w: FW, black: 1, ...o });

  /* ---- scenes: p runs from 0 to 1 while the section is pinned ---- */
  function macro(h, time) {
    const up = view.asp < 1.15; frame("macro", { x: up ? -1.1 : 0, y: up ? 0.35 : 0, w: FW * (up ? 2.3 : 1) * mix(1.25, 0.8, soft(h)), alpha: 1 - ramp(h, 0.2, 0.42) });
    quad("chip", { w: 2.126 * mix(2.3, 1, out(span(h, 0.2, 1))), rz: mix(0.16, 0, soft(h)), y: bob(time), alpha: ramp(h, 0.3, 0.38), light: ramp(h, 0.3, 0.6) });
  }
  const bob = (t) => Math.sin(t * 0.8) * 0.012;
  const SKY = [0.42, 0.74, 1, 1], OK = [0.5, 0.86, 0.58, 1], NO = [1, 0.47, 0.4, 1];
  function chip(p, time) {
    const e = soft(span(p, 0.12, 0.5)), d = e * 2, k = mix(1, 0.8, e), b = bob(time), run = ramp(p, 0.46, 0.56);
    const layer = (name, w, y, move, extra) => quad(name, { w: w * k, y: (y + move * d) * k + b, ...extra });
    if (p < 0.13) return quad("chip", { w: 2.126, y: b });
    layer("pins", 2.126, -0.02, -0.25, { alpha: ramp(p, 0.13, 0.2) });
    layer("board", 2.126, 0, -0.1, {});
    layer("die", 1.16, 0.05, 0.05, { light: 1 + run * 0.35 });
    if (run) tokens(time, run, k, b + (0.05 + 0.05 * d) * k);
    layer("lid", 1.813, 0.046, 0.31, {});
    quad("chip", { w: 2.126, y: b, alpha: 1 - ramp(p, 0.13, 0.17) });
  }
  // Requests: seven lanes on the die take one each. A request with no free lane turns red and leaves.
  function tokens(time, a, k, y0) {
    for (let i = 0; i < 16; i++) {
      const t = (time * 0.23 + i * 0.618) % 1, lane = (i * 3) % 7, ly = (lane - 3) * 0.045 * k, late = i % 5 === 4;
      const w = 0.1 + (i % 3) * 0.035, fade = a * ramp(t, 0, 0.14) * (1 - ramp(t, 0.9, 1)), lx = (lane - 3) * 0.1 * k;
      if (late) { const u = span(t, 0.38, 1), x = t < 0.38 ? mix(-1.3, -0.62, out(t / 0.38)) : -0.62 - u * 0.4; quad(null, { x, y: y0 + ly + 0.12 - u * u * 1.1, w, h: 0.05, round: 0.025, tint: t < 0.38 ? SKY : NO, alpha: fade, rz: u * 1.6 }); continue; }
      if (t < 0.4) quad(null, { x: mix(-1.3, lx - 0.28 * k, out(t / 0.4)), y: mix(y0 + ly * 4, y0 + ly + 0.05 * k, out(t / 0.4)), w, h: 0.05, round: 0.025, tint: SKY, alpha: fade });
      else if (t > 0.56) { const u = span(t, 0.56, 1); quad(null, { x: mix(lx + 0.28 * k, 2.1, u * u), y: mix(y0 + ly - 0.06 * k, y0 + ly * 4, u), w, h: 0.05, round: 0.025, tint: OK, alpha: fade }); }
    }
  }
  const SCREENS = ["s-today", "s-study", "s-reader", "s-tech"], PW = 0.792, SW = 0.716;
  function phone(p, time) {
    const turn = mix(-1.42, 0, out(span(p, 0, 0.3))) + Math.sin(time * 0.5) * 0.05 * ramp(p, 0.3, 0.45) + ramp(p, 0.9, 1) * 0.25, k = mix(1.08, 0.92, ramp(p, 0.42, 0.6)), b = bob(time);
    const cards = [], on = ramp(p, 0.44, 0.66);
    for (let i = 0; i < 6; i++) {
      const a = i * (Math.PI / 3) + (1 - on) * 1.6 + span(p, 0.44, 1) * 2.4 + time * 0.03, r = mix(0.1, 1.2, on), z = Math.cos(a) * r;
      cards.push([z, () => quad(`card${i + 1}`, { x: Math.sin(a) * r * 0.66, z, y: ((i % 3) - 1) * 0.34 * on + b, w: 0.56 * mix(0.4, 1, on), ry: Math.sin(a) * 0.7, round: 0.04, alpha: on, light: mix(0.3, 1, span(z, -1.2, 0.9)) })]);
    }
    cards.sort((x, y) => x[0] - y[0]);
    for (const [z, draw] of cards) if (z < 0) draw();
    const N = 24; for (let i = 0; i < N; i++) { const q = i / (N - 1), l = 0.5 + 0.55 * Math.sin(Math.PI * q) ** 0.5; quad("phone", { w: PW * k, y: b, z: (-0.085 + 0.083 * q) * k, g: turn, light: i === N - 1 ? 1.35 : l, tint: i === N - 1 ? undefined : [1, 0.97, 0.92, 1] }); }
    const s = span(p, 0.2, 0.84) * SCREENS.length * 0.999, n = Math.min(SCREENS.length - 1, s | 0), slide = n < SCREENS.length - 1 ? ramp(s - n, 0.72, 1) : 0;
    const scr = (name, push) => quad(name, { w: SW * k, h: SW * k * 2.164, y: b, z: 0.002, g: turn, round: 0.066 * k, push, alpha: ramp(p, 0.05, 0.2) });
    scr(SCREENS[n], slide); if (slide) scr(SCREENS[n + 1], slide - 1);
    for (const [z, draw] of cards) if (z >= 0) draw();
  }
  const burst = { a: null, b: null };
  function field(p, time) {
    const k = ramp(p, 0.16, 0.44) * (1 - ramp(p, 0.58, 0.79)), gone = clamp(ramp(p, 0.16, 0.2) - ramp(p, 0.76, 0.81)), cube = ramp(p, 0.24, 0.4) * (1 - ramp(p, 0.58, 0.72));
    frame("field", { w: FW * 0.84, y: bob(time), alpha: 1 - gone, light: 1 + 0.12 * Math.sin(time * 1.2) });
    if (gone && burst.ready) dust(burst, k, time, gone * mix(1, 0.55, k), 0.16);
    quad("cube", { w: 0.3 * mix(0.3, 1, cube), y: 0.02 + bob(time) * 2, alpha: cube, light: 1 + 0.25 * Math.sin(time * 2.2) });
  }
  function bubble(p, time) {
    const e = ramp(p, 0.14, 0.42) * (1 - ramp(p, 0.56, 0.84)), N = 5;
    for (let i = N - 1; i >= 0; i--) { const s = i * e; if (i && e < 0.01) continue; frame("bubble", { w: FW * 0.84 * (1 - s * 0.08), x: s * 0.2 - e * 0.28, y: s * 0.075 - e * 0.13 + bob(time + i * 0.5), alpha: i ? mix(1, 0.34, i / N) * ramp(e, 0, 0.3) : 1, light: i ? 0.9 : 1 + 0.5 * ramp(p, 0.72, 0.9), tint: i ? [0.75, 0.95, 0.9, 1] : [1, 1, 1, 0] }); }
  }
  const at = (cx, cy) => [(cx - 0.5) * FW, (0.5 - cy) * 2];
  const PIECES = [["rug", 0.4857, 0.5915, 0.2088], ["sofa", 0.4355, 0.508, 0.149], ["shelf", 0.577, 0.39, 0.0895], ["lamp", 0.4901, 0.416, 0.0632], ["table", 0.4917, 0.5742, 0.0776], ["dining", 0.6434, 0.5886, 0.139]];
  function room(p, time) {
    const Z = 1.22, b = bob(time), lit = ramp(p, 0.72, 0.84);
    frame("room", { w: FW * Z, y: b, light: 0.9, alpha: 1 - lit });
    if (lit < 1) PIECES.forEach(([n, cx, cy, w], i) => { const t = span(p, 0.12 + i * 0.085, 0.3 + i * 0.085), [x, y] = at(cx, cy); if (t) quad(n, { x: x * Z, y: y * Z + b + (1 - out(t)) * 1.1, w: w * FW * Z, rz: (1 - out(t)) * (i % 2 ? 0.25 : -0.25), alpha: ramp(t, 0, 0.35) * (1 - lit), light: 0.95 }); });
    frame("home", { w: FW * Z, y: b, alpha: lit });
  }
  function words(p, time) {
    const Z = 0.64, r = ramp(p, 0.15, 0.62); frame("words", { w: FW * Z, alpha: 1 - ramp(p, 0.66, 0.72) });
    frame("arcs", { w: FW * Z, ring: [0.44, 0.5, r * 1.1, 0.16], alpha: r ? 1 : 0, light: 1 + 0.08 * Math.sin(time * 2) * r });
  }
  const SCENES = [
    { need: ["macro", "chip"], draw: macro, x: 0 }, { need: ["chip", "pins", "board", "die", "lid"], draw: chip, x: 0.62 },
    { need: ["phone", ...SCREENS, ...[1, 2, 3, 4, 5, 6].map((i) => "card" + i)], draw: phone, x: 0.56 }, { need: ["field", "cube"], draw: field, x: 0.6 },
    { need: ["bubble"], draw: bubble, x: 0.56 }, { need: ["room", "home", ...PIECES.map((x) => x[0])], draw: room, x: 0.62 }, { need: ["words", "arcs"], draw: words, x: 0.56 }];

  /* ---- dust: a scene is drawn small, and each point takes its place and colour from a lit pixel ---- */
  const GW = 400; let fbo, GH;
  const pose = (i) => { const wide = view.asp > 1.15; view.fit = wide ? Math.min(1, view.asp / 1.5) : view.asp / 1.02; view.ox = wide ? SCENES[i].x : 0; view.oy = wide ? 0 : 0.34; };
  function sample(i, p) {
    GH = Math.max(60, Math.round(GW / view.asp)); let gw = GW; if (view.asp < 1) { GH = 400; gw = Math.round(400 * view.asp); }
    fbo ??= gl.createFramebuffer(); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gw, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, gw, GH); gl.clear(gl.COLOR_BUFFER_BIT);
    const keep = { ...view }; view.tx = view.ty = 0; view.alpha = 1; pose(i); SCENES[i].draw(p, 0); Object.assign(view, keep);
    const px = new Uint8Array(gw * GH * 4); gl.readPixels(0, 0, gw, GH, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(t); gl.viewport(0, 0, canvas.width, canvas.height);
    const sum = new Float32Array(gw * GH); let s = 0; for (let k = 0; k < sum.length; k++) { const l = Math.max(px[k * 4], px[k * 4 + 1], px[k * 4 + 2]); s += l > 16 ? 30 + l : 0; sum[k] = s; }
    const list = []; let k = 0; for (let n = 0; n < COUNT; n++) { const v = ((n + Math.random()) / COUNT) * s; while (k < sum.length - 1 && sum[k] < v) k++; const x = (k % gw) + Math.random(), y = ((k / gw) | 0) + Math.random(); list.push([(x / gw) * 2 - 1, (y / GH) * 2 - 1, px[k * 4] / 255, px[k * 4 + 1] / 255, px[k * 4 + 2] / 255]); }
    return list;
  }
  // Both pictures are put in the same order (column by column, then by height), so neighbours stay neighbours on the way.
  const order = (l) => { const c = 220, n = Math.ceil(l.length / c), s = l.sort((a, b) => a[0] - b[0]), o = []; for (let i = 0; i < c; i++) o.push(...s.slice(i * n, (i + 1) * n).sort((a, b) => a[1] - b[1])); return o; };
  function cloud(a, b) {
    const f = new Float32Array(COUNT * 11); for (let i = 0; i < COUNT; i++) f.set([a[i][0], a[i][1], b[i][0], b[i][1], a[i][2], a[i][3], a[i][4], b[i][2], b[i][3], b[i][4], clamp((i / COUNT) * 0.75 + Math.random() * 0.25)], i * 11);
    const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW);
    [["a", 2, 0], ["b", 2, 8], ["ca", 3, 16], ["cb", 3, 28], ["r", 1, 40]].forEach(([n, c, o]) => { const l = D.at(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 44, o); });
    return { vao, buf, ready: true };
  }
  const drop = (c) => { if (c?.ready) { gl.deleteVertexArray(c.vao); gl.deleteBuffer(c.buf); } };
  function dust(c, t, time, alpha, swirl) {
    gl.useProgram(D.p); gl.bindVertexArray(c.vao); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.uniform1f(D.u.t, t); gl.uniform1f(D.u.time, time); gl.uniform1f(D.u.alpha, alpha * view.alpha); gl.uniform1f(D.u.swirl, swirl); gl.uniform1f(D.u.asp, view.asp);
    gl.uniform1f(D.u.size, Math.max(1.6, (canvas.height / 900) * (small ? 2 : 2.1))); gl.drawArrays(gl.POINTS, 0, COUNT);
  }
  const flows = []; // flows[i]: from the end of scene i to the start of scene i + 1
  const ready = (i) => SCENES[i]?.need.every((n) => pics[n]?.tex);
  function prepare() {
    for (let i = 1; i < SCENES.length - 1; i++) if (!flows[i] && ready(i) && ready(i + 1)) { flows[i] = cloud(order(sample(i, 1)), order(sample(i + 1, 0))); return; }
    if (!burst.ready && ready(3)) {
      const a = sample(3, 0), W = 1 / view.asp; let cx = 0, cy = 0; for (const v of a) { cx += v[0] / COUNT; cy += v[1] / COUNT; }
      Object.assign(burst, cloud(a, a.map((v) => { const dx = (v[0] - cx) / W, dy = v[1] - cy, r = 0.35 + Math.random() ** 2 * 1.5, j = Math.random() * 6.28; return [v[0] + (dx * r + Math.cos(j) * 0.14) * W, v[1] + dy * r + Math.sin(j) * 0.14 + Math.random() * 0.22, v[2], v[3], v[4]]; })));
    }
  }

  /* ---- time line ---- */
  let marks = [], H = 1, y = scrollY, last = 0, live = true, mx = 0, my = 0;
  function measure() {
    H = canvas.clientHeight; const d = Math.min(small ? 2 : 1.75, devicePixelRatio), w = Math.round(canvas.clientWidth * d), h = Math.round(H * d);
    marks = sections.map((s) => { const r = s.getBoundingClientRect(); return { top: r.top + scrollY, pin: Math.max(1, r.height - H) }; });
    marks.end = marks.at(-1).top + marks.at(-1).pin + H;
    if (canvas.width === w && canvas.height === h) return;
    const turned = Math.abs(view.asp - w / h) > 0.01; canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); view.asp = w / h;
    if (turned) { flows.forEach(drop); flows.length = 0; drop(burst); burst.ready = false; }
  }
  new ResizeObserver(measure).observe(document.body); addEventListener("resize", measure); measure();
  if (matchMedia("(pointer: fine)").matches) addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000), time = now / 1000; last = now;
    const jump = Math.abs(scrollY - y) > H * 3; y = jump ? scrollY : y + (scrollY - y) * (1 - Math.exp(-dt * 11)); if (Math.abs(scrollY - y) < 0.2) y = scrollY;
    view.tx += (mx * 0.1 - view.tx) * 0.06; view.ty += (-my * 0.07 - view.ty) * 0.06;
    let i = marks.length - 1; while (i > 0 && y < marks[i].top - H * 0.5) i--;
    onFrame(marks.map((m) => (y - m.top) / m.pin), i);
    const show = y < marks.end + H * 0.1; if (show !== live) { live = show; canvas.style.visibility = show ? "" : "hidden"; } if (!show) return;
    prepare(); gl.clear(gl.COLOR_BUFFER_BIT);
    const fade = 1 - ramp(y, marks.end - H, marks.end - H * 0.35);
    for (let k = 0; k < marks.length; k++) {
      const m = marks[k], n = marks[k + 1], p = clamp((y - m.top) / m.pin), from = k > 1 ? k - 1 : -1;
      // t: how far the stream into this scene, or out of it, has come
      const flow = (j) => span(y, marks[j].top + marks[j].pin - H * 0.15, marks[j + 1].top + H * 0.05);
      const inn = from > 0 ? flow(from) : 1, outt = k > 0 && n ? flow(k) : 0;
      if (k === 0 && y > n.top) continue; if (k === 1 && y < m.top) continue; if (k > 1 && inn === 0) continue; if (outt === 1) continue;
      if (!ready(k)) continue;
      const smooth = flows[k - 1]?.ready || k < 2; view.alpha = fade * (smooth ? ramp(inn, 0.82, 1) : inn) * (flows[k]?.ready ? 1 - ramp(outt, 0, 0.14) : 1 - outt);
      const q = k === 0 ? clamp((y - m.top) / (n.top - m.top)) : p; pose(k);
      if (k === 0) { const on = ramp(q, 0.55, 1); view.ox = view.asp > 1.15 ? SCENES[1].x * on : 0; view.oy *= on; } // the chip moves to its place in the next section
      SCENES[k].draw(q, time);
      if (outt > 0 && flows[k]?.ready) { view.alpha = fade; dust(flows[k], outt, time, ramp(outt, 0, 0.1) * (1 - ramp(outt, 0.88, 1)), 0.34); }
    }
  }
  (async () => { for (const s of SCENES) await Promise.all(s.need.map(load)); })().catch((e) => console.error("film", e));
  requestAnimationFrame(tick);
  return { place: (i, p) => marks[i].top + marks[i].pin * p };
}
