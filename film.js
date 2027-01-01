// One canvas, drawn from the scroll position. Scenes are photo layers; between scenes the picture turns into its own pixels.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const span = (p, a, b) => clamp((p - a) / (b - a)), soft = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3;
export const ramp = (p, a, b) => soft(span(p, a, b));
export const FW = 32 / 9;
const DEPTH = 5;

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
  if (black > .5) { vec2 e = smoothstep(vec2(0.), vec2(.06), uv) * smoothstep(vec2(0.), vec2(.06), 1. - uv); c.rgb = max(c.rgb - .018, 0.) * 1.018 * e.x * e.y; o = vec4(c.rgb * a, black > 1.5 ? a : 0.); }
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

export function film(canvas, sections, make, onFrame) {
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
    const blob = await (await fetch(`/assets/film/${small ? "s/" : ""}${name}.webp`)).blob(), im = await createImageBitmap(blob, { premultiplyAlpha: "none" });
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    pics[name] = { tex, ratio: im.height / im.width }; im.close(); return pics[name];
  })());

  // A screen is a picture drawn with canvas 2D. It is drawn again only when its key changes.
  function screen(name, w, h, key, draw) {
    const k = small ? 0.6 : 1; let s = pics[name];
    if (!s) { const el = new OffscreenCanvas(Math.round(w * k), Math.round(h * k)); s = pics[name] = { el, g: el.getContext("2d"), tex: gl.createTexture(), ratio: h / w, key: null }; gl.bindTexture(gl.TEXTURE_2D, s.tex); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
    if (s.key === key) return name;
    const W = Math.round(w * k), H2 = Math.round(h * k); if (s.el.width !== W || s.el.height !== H2) { s.el.width = W; s.el.height = H2; s.ratio = h / w; }
    s.key = key; s.g.setTransform(k, 0, 0, k, 0, 0); s.g.clearRect(0, 0, w, h); draw(s.g, w, h);
    gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.el); gl.generateMipmap(gl.TEXTURE_2D); return name;
  }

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
    if (black === 1) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // A picture on black. It covers what is under it, so states of one place can fade into each other. black: 1 adds its light instead.
  const frame = (name, o = {}) => quad(name, { w: FW, black: 2, ...o });

  const kit = { view, quad, frame, screen, bob: (t) => Math.sin(t * 0.8) * 0.012, scatter: (k, time, alpha, swirl = 0.16) => { const b = bursts[at]; if (b?.ready) dust(b, k, time, alpha, swirl); return !!b?.ready; } };
  const SCENES = make(kit), bursts = []; let at = 0; // at: the scene that is drawn now

  /* ---- dust: a scene is drawn small, and each point takes its place and colour from a lit pixel ---- */
  const GW = 400; let fbo, GH;
  const pose = (i, p = 0.5) => { const wide = view.asp > 1.15; view.fit = wide ? Math.min(1, view.asp / 1.5) : view.asp / 1.02; view.ox = wide ? SCENES[i].x : 0; view.oy = wide ? 0 : 0.34; view.fit *= mix(0.965, 1.035, soft(p)); }; // the camera never stands still
  function sample(i, p) {
    GH = Math.max(60, Math.round(GW / view.asp)); let gw = GW; if (view.asp < 1) { GH = 400; gw = Math.round(400 * view.asp); }
    fbo ??= gl.createFramebuffer(); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gw, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, gw, GH); gl.clear(gl.COLOR_BUFFER_BIT);
    const keep = { ...view }; view.tx = view.ty = 0; view.alpha = 1; pose(i, p); const was = at; at = i; SCENES[i].draw(p, 0); at = was; Object.assign(view, keep);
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
    for (let i = 0; i < SCENES.length - 1; i++) if (!SCENES[i].join && !flows[i] && ready(i) && ready(i + 1)) { flows[i] = cloud(order(sample(i, 1)), order(sample(i + 1, 0))); return; }
    for (let i = 0; i < SCENES.length; i++) if (SCENES[i].burst && !bursts[i] && ready(i)) {
      const a = sample(i, 0), W = 1 / view.asp; let cx = 0, cy = 0; for (const v of a) { cx += v[0] / COUNT; cy += v[1] / COUNT; }
      bursts[i] = cloud(a, a.map((v) => { const dx = (v[0] - cx) / W, dy = v[1] - cy, r = 0.35 + Math.random() ** 2 * 1.5, j = Math.random() * 6.28; return [v[0] + (dx * r + Math.cos(j) * 0.14) * W, v[1] + dy * r + Math.sin(j) * 0.14 + Math.random() * 0.22, v[2], v[3], v[4]]; })); return;
    }
  }

  /* ---- time line ---- */
  let marks = [], H = 1, y = scrollY, speed = 0, last = 0, live = true, mx = 0, my = 0;
  function measure() {
    H = canvas.clientHeight; const d = Math.min(small ? 2 : 1.75, devicePixelRatio), w = Math.round(canvas.clientWidth * d), h = Math.round(H * d);
    marks = sections.map((s) => { const r = s.getBoundingClientRect(); return { top: r.top + scrollY, pin: Math.max(1, r.height - H) }; });
    marks.end = marks.at(-1).top + marks.at(-1).pin + H;
    if (canvas.width === w && canvas.height === h) return;
    const turned = Math.abs(view.asp - w / h) > 0.01; canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); view.asp = w / h;
    if (turned) { for (const l of [flows, bursts]) { l.forEach(drop); l.length = 0; } }
  }
  new ResizeObserver(measure).observe(document.body); addEventListener("resize", measure); measure();
  if (matchMedia("(pointer: fine)").matches) addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000), time = now / 1000; last = now;
    const jump = Math.abs(scrollY - y) > H * 3; if (jump) { y = scrollY; speed = 0; }
    for (let n = 0; n < 4; n++) { speed += ((scrollY - y) * 121 - speed * 22) * (dt / 4); y += speed * (dt / 4); } // a spring without bounce, so that the film starts and stops softly
    if (Math.abs(scrollY - y) < 0.2 && Math.abs(speed) < 4) { y = scrollY; speed = 0; }
    view.tx += (mx * 0.1 - view.tx) * 0.06; view.ty += (-my * 0.07 - view.ty) * 0.06;
    let i = marks.length - 1; while (i > 0 && y < marks[i].top - H * 0.5) i--;
    onFrame(marks.map((m) => (y - m.top) / m.pin), i);
    const show = y < marks.end + H * 0.1; if (show !== live) { live = show; canvas.style.visibility = show ? "" : "hidden"; } if (!show) return;
    prepare(); gl.clear(gl.COLOR_BUFFER_BIT);
    const fade = 1 - ramp(y, marks.end - H, marks.end - H * 0.35);
    for (let k = 0; k < marks.length; k++) {
      const m = marks[k], n = marks[k + 1], join = SCENES[k].join && n, joined = k > 0 && SCENES[k - 1].join;
      // How far the stream out of scene j has come.
      const flow = (j) => span(y, marks[j].top + marks[j].pin - H * 0.24, marks[j + 1].top + H * 0.1);
      if ((join && y > n.top) || (joined && y < m.top)) continue;
      const inn = k === 0 || joined ? 1 : flow(k - 1), outt = n && !join ? flow(k) : 0; if (inn === 0 || outt === 1 || !ready(k)) continue;
      view.alpha = fade * (flows[k - 1]?.ready || inn === 1 ? ramp(inn, 0.82, 1) : inn) * (flows[k]?.ready ? 1 - ramp(outt, 0, 0.14) : 1 - outt);
      const q = clamp((y - m.top) / (join ? n.top - m.top : m.pin)); at = k; pose(k, q);
      if (join) { const on = ramp(q, 0.55, 1); view.ox = mix(view.ox, view.asp > 1.15 ? SCENES[k + 1].x : 0, on); } // the object moves to its place in the next section
      SCENES[k].draw(q, time);
      if (outt > 0 && flows[k]?.ready) { view.alpha = fade; dust(flows[k], outt, time, ramp(outt, 0, 0.1) * (1 - ramp(outt, 0.88, 1)), 0.34); }
    }
  }
  (async () => { for (const s of SCENES) await Promise.allSettled(s.need.map(load)); })().catch((e) => console.error("film", e));
  requestAnimationFrame(tick);
  return { place: (i, p) => marks[i].top + marks[i].pin * p };
}
