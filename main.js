const $ = (s) => document.querySelector(s), still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), json = (f) => fetch(f).then((r) => r.json());

// Runs draw(seconds since the last frame) only while the element is on the screen.
function whileSeen(el, draw) {
  let on = false, last = 0;
  const tick = (t) => { if (!on) return; draw(Math.min(0.05, (t - last) / 1000)); last = t; requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; last = performance.now(); requestAnimationFrame(tick); } else if (!e.isIntersecting) on = false;
  }).observe(el);
}
function pick(group, fn) {
  const all = [...group.children];
  const set = (b) => { all.forEach((x) => { x.setAttribute("aria-checked", x === b); x.tabIndex = x === b ? 0 : -1; }); fn(b.dataset); };
  all.forEach((b, i) => {
    b.tabIndex = b.getAttribute("aria-checked") === "true" ? 0 : -1;
    b.addEventListener("click", () => set(b));
    b.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const n = all[(i + d + all.length) % all.length]; n.focus(); set(n); } });
  });
}

/* The name: nine letters share the width of the page. */
async function nameplate() {
  const root = $("#name"), STEPS = [50, 100, 150];
  await document.fonts.load("800 100px Anybody");
  let lines = [], x = null, idle = 0;
  function build() {
    const words = root.clientWidth < 700 ? ["Rutik", "Pol"] : ["Rutik Pol"];
    root.innerHTML = words.map((w) => `<div class="line" aria-hidden="true">${[...w].map((c) => (c === " " ? "<i></i>" : `<span>${c}</span>`)).join("")}</div>`).join("");
    lines = [...root.children].map((line) => {
      const letters = [...line.querySelectorAll("span")];
      line.style.fontSize = "100px"; line.style.width = "max-content";
      const widths = STEPS.map((s) => { letters.forEach((l) => (l.style.fontVariationSettings = `"wdth" ${s}`)); return letters.map((l) => l.getBoundingClientRect().width); });
      const gap = line.querySelector("i") ? 16 : 0, mid = widths[0].reduce((a, w, i) => a + (w + widths[1][i]) / 2, gap);
      const size = (100 * root.clientWidth) / mid;
      line.style.fontSize = size + "px"; line.style.width = "";
      return { letters, widths, room: 100 * root.clientWidth / size - gap, t: letters.map(() => 0.5) };
    });
  }
  const width = (l, i, t) => (t < 1 ? l.widths[0][i] + (l.widths[1][i] - l.widths[0][i]) * t : l.widths[1][i] + (l.widths[2][i] - l.widths[1][i]) * (t - 1));
  function draw(dt) {
    idle += dt;
    const at = x ?? (still.matches ? null : 0.5 + 0.46 * Math.sin(idle * 0.7));
    for (const l of lines) {
      const n = l.letters.length;
      const want = l.letters.map((_, i) => 0.3 + (at === null ? 0.2 : 1.7 * Math.exp(-(((i + 0.5) / n - at) ** 2) / 0.012)));
      l.t = l.t.map((v, i) => v + (want[i] - v) * Math.min(1, dt * 9));
      let lo = -2, hi = 2;                          // one shift for all letters makes them fill the line exactly
      for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2, sum = l.t.reduce((a, v, i) => a + width(l, i, clamp(v + m, 0, 2)), 0); if (sum > l.room) hi = m; else lo = m; }
      l.letters.forEach((s, i) => (s.style.fontVariationSettings = `"wdth" ${(50 + 50 * clamp(l.t[i] + lo, 0, 2)).toFixed(1)}`));
    }
  }
  build(); draw(1);
  let w = root.clientWidth;
  addEventListener("resize", () => { if (root.clientWidth !== w) { w = root.clientWidth; build(); draw(1); } });
  const move = (e) => { const r = root.getBoundingClientRect(); x = (e.clientX - r.left) / r.width; };
  root.addEventListener("pointermove", move); root.addEventListener("pointerdown", move);
  root.addEventListener("pointerleave", () => { x = null; });
  whileSeen(root, draw);
}

/* Cybertron: clients, seven slots, and a 429 when all are busy. Four times slower than real life. */
function pool() {
  const cv = $("#pool"), g = cv.getContext("2d"), SLOTS = 7, SLOW = 4, FLY = 0.55, LAT = { FP32: 0.431, FP16: 0.225 };
  let W, H, narrow, clients = [], slots = Array(SLOTS).fill(null), drops = [], prec = "FP32", served = 0, refused = 0;
  const size = () => {
    const w = cv.clientWidth, d = Math.min(2, devicePixelRatio); narrow = w < 620; W = narrow ? 420 : 1200; H = narrow ? 470 : 430;
    cv.style.aspectRatio = `${W}/${H}`; cv.width = w * d; cv.height = (w * d * H) / W; g.setTransform((w * d) / W, 0, 0, (w * d) / W, 0, 0);
  };
  const cy = (i) => H / 2 - 21 + (i - (clients.length - 1) / 2) * Math.min(46, (H - 110) / Math.max(1, clients.length - 1)), sy = (i) => 34 + (i * (H - 110)) / (SLOTS - 1);
  const X = () => (narrow ? { c: 22, a: 130, b: 330, o: 398 } : { c: 60, a: 420, b: 800, o: 1130 });
  const add = () => ({ s: "wait", t: Math.random() * 0.8, len: 0.4 + Math.random() * 0.6 });
  const setN = (n) => { while (clients.length < n) clients.push(add()); clients.slice(n).forEach((c) => { if (c.slot != null) slots[c.slot] = null; }); clients.length = n; };
  const box = (x, y, w, h, c, r = 6) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const ease = (t) => 1 - (1 - t) ** 3;
  function draw(dt) {
    const p = X(); g.clearRect(0, 0, W, H); g.font = `600 ${narrow ? 15 : 17}px Hanken, sans-serif`; g.textBaseline = "middle";
    for (let i = 0; i < SLOTS; i++) box(p.a, sy(i) - 17, p.b - p.a, 34, "#1c3488", 10);
    clients.forEach((c, i) => {
      const w = (narrow ? 26 : 46) * c.len + 12; c.t -= dt;
      box(p.c - 9, cy(i) - 9, 18, 18, "#6f8cf0", 9);
      if (c.s === "wait" && c.t <= 0) { c.s = "fly"; c.t = FLY; c.len = 0.3 + Math.random() * 0.7; c.aim = slots.indexOf(null); if (c.aim >= 0) slots[c.aim] = c; c.slot = c.aim >= 0 ? c.aim : null; }
      else if (c.s === "fly") {
        const k = ease(clamp(1 - c.t / FLY, 0, 1)), ty = c.slot != null ? sy(c.slot) : sy(i % SLOTS);
        box(p.c + 14 + (p.a - p.c - 14 - (c.slot != null ? 0 : w)) * k, cy(i) + (ty - cy(i)) * k - 11, w, 22, "#ffc62b");
        if (c.t <= 0) {
          if (c.slot != null) { c.s = "work"; c.full = c.t = LAT[prec] * SLOW * (0.8 + c.len * 0.35); }
          else { refused++; drops.push({ x: p.a - w, y: ty, w, vx: -60 - Math.random() * 60, vy: -120, a: 0 }); c.s = "wait"; c.t = 0.05 * SLOW + Math.random() * 0.5; }
        }
      } else if (c.s === "work") {
        const k = clamp(1 - c.t / c.full, 0.03, 1); box(p.a + 5, sy(c.slot) - 12, (p.b - p.a - 10) * k, 24, "#ffc62b", 7);
        if (c.t <= 0) { slots[c.slot] = null; c.from = c.slot; c.slot = null; served++; c.s = "out"; c.t = FLY; }
      } else if (c.s === "out") {
        const k = ease(clamp(1 - c.t / FLY, 0, 1)); g.globalAlpha = 1 - k * k; box(p.b + 8 + (p.o - p.b - 40) * k, sy(c.from) - 11, narrow ? 34 : 52, 22, "#7be3a2");
        g.fillStyle = "#0e1f60"; g.fillText("200", p.b + (narrow ? 12 : 20) + (p.o - p.b - 40) * k, sy(c.from) + 1); g.globalAlpha = 1;
        if (c.t <= 0) { c.s = "wait"; c.t = 0.1; }
      }
    });
    drops = drops.filter((d) => {
      d.a += dt; d.vy += 700 * dt; d.x += d.vx * dt; d.y += d.vy * dt; g.globalAlpha = clamp(1.4 - d.a, 0, 1);
      box(d.x, d.y - 11, Math.max(d.w, 38), 22, "#ff8a70"); g.fillStyle = "#0e1f60"; g.fillText("429", d.x + 5, d.y + 1); g.globalAlpha = 1; return d.y < H + 20;
    });
    g.fillStyle = "#c9d4ff"; const y = H - 22; g.textAlign = "left"; g.fillText(narrow ? "clients" : "clients", p.c - 12, y); g.textAlign = "center"; g.fillText("7 slots", (p.a + p.b) / 2, y); g.textAlign = "right"; g.fillText(narrow ? "" : "answers", p.o + 10, y); g.textAlign = "left";
    $("#served").textContent = served; $("#refused").textContent = refused;
  }
  $("#clients").addEventListener("input", (e) => { $("#clientsOut").textContent = e.target.value; setN(+e.target.value); });
  pick($("#cybertron .pick"), (d) => { prec = d.p; });
  size(); setN(+$("#clients").value); $("#clientsOut").textContent = clients.length; addEventListener("resize", size); whileSeen(cv, draw);
}

/* LORA: three real questions. */
async function quiz() {
  const root = $("#quiz"), all = await json("assets/quiz.json"); let n = 0;
  const show = (focus) => {
    const q = all[n % all.length], opts = [q.a, ...q.d].sort(() => Math.random() - 0.5);
    root.innerHTML = `<h3 tabindex="-1"></h3>`; root.firstChild.textContent = q.q;
    const after = document.createElement("div"); after.className = "after";
    opts.forEach((o) => {
      const b = document.createElement("button"); b.className = "opt"; b.type = "button"; b.textContent = o; root.append(b);
      b.addEventListener("click", () => {
        root.querySelectorAll(".opt").forEach((x) => { x.disabled = true; if (x.textContent === q.a) x.classList.add("right"); });
        if (o !== q.a) b.classList.add("wrong");
        after.innerHTML = `<b>${o === q.a ? "Correct." : "Not this one."}</b><button class="act" type="button">Next question</button><a href="https://rppol.github.io/lora-the-explorer/src/main/java/com/rutik/systemdesign/game/#/reader/${q.m}/${q.f}">Read the full page</a>`;
        after.querySelector("button").addEventListener("click", () => { n++; show(true); }); after.querySelector("button").focus({ preventScroll: true });
      });
    });
    root.append(after); if (focus) root.firstChild.focus({ preventScroll: true });
  };
  show();
}

/* Snapshot: a reaction-diffusion run in Float32 bytes. The two copies are equal only if every byte is. */
function snapshot() {
  const N = 150, EVERY = 200, PER = 8, cells = N * N;
  const seed = () => { const s = { u: new Float32Array(cells).fill(1), v: new Float32Array(cells), step: 0 }; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 14; k++) { const x = 10 + ((rnd() * 126) | 0), y = 10 + ((rnd() * 126) | 0); for (let j = -4; j < 5; j++) for (let i = -4; i < 5; i++) { s.u[(y + j) * N + x + i] = 0.5; s.v[(y + j) * N + x + i] = 0.25; } } return s; };
  const nu = new Float32Array(cells), nv = new Float32Array(cells);
  function step(s) {
    const { u, v } = s;
    for (let y = 0; y < N; y++) { const a = ((y + N - 1) % N) * N, b = ((y + 1) % N) * N, c = y * N;
      for (let x = 0; x < N; x++) { const l = (x + N - 1) % N, r = (x + 1) % N, i = c + x, q = u[i] * v[i] * v[i];
        nu[i] = u[i] + 0.16 * (u[c + l] + u[c + r] + u[a + x] + u[b + x] - 4 * u[i]) - q + 0.0545 * (1 - u[i]);
        nv[i] = v[i] + 0.08 * (v[c + l] + v[c + r] + v[a + x] + v[b + x] - 4 * v[i]) + q - 0.1165 * v[i]; } }
    u.set(nu); v.set(nv); s.step++;
  }
  const sum = (s) => { let h = 2166136261; for (const a of [s.u, s.v]) { const w = new Uint32Array(a.buffer); for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w[i], 16777619); } return (h >>> 0).toString(16).padStart(8, "0"); };
  const paint = (cv, s) => { const g = cv.getContext("2d"), im = g.createImageData(N, N); for (let i = 0; i < cells; i++) { const k = s ? clamp(s.v[i] * 3.1, 0, 1) : 0; im.data[i * 4] = 18 + 237 * Math.min(1, k * 1.5); im.data[i * 4 + 1] = 5 + 206 * k ** 1.4; im.data[i * 4 + 2] = 3 + 74 * k ** 2; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); };
  const copy = (s) => ({ u: s.u.slice(), v: s.v.slice(), step: s.step });
  let ref = seed(), job = seed(), saved = copy(job), frame = 0;
  const note = $("#snapNote"), btn = $("#kill"), state = $("#jobState");
  const hint = () => (note.textContent = `Saves its bytes every ${EVERY} steps.`);
  btn.addEventListener("click", () => {
    if (job) { job = null; state.textContent = "Dead"; $("#jobSum").textContent = "no memory"; paint($("#job"), null); btn.textContent = "Bring it back"; note.textContent = `Last save: step ${saved.step}.`; }
    else { job = copy(saved); state.textContent = "Catching up"; btn.textContent = "Kill it"; note.textContent = `Started again from step ${job.step}.`; }
  });
  hint();
  whileSeen($("#ref"), () => {
    if (ref.step < 12000) for (let i = 0; i < PER; i++) step(ref);
    if (job) { let k = PER * 5; while (k-- && job.step < ref.step) { step(job); if (job.step % EVERY === 0) saved = copy(job); } }
    if (frame++ % 3) return;
    paint($("#ref"), ref); $("#refSum").textContent = `step ${ref.step}  ${sum(ref)}`;
    if (!job) return;
    paint($("#job"), job); $("#jobSum").textContent = `step ${job.step}  ${sum(job)}`;
    if (state.textContent === "Catching up" && job.step === ref.step) { const same = sum(job) === sum(ref); state.textContent = same ? "Same bytes" : "Different"; note.textContent = same ? `Every byte matches at step ${job.step}.` : "The bytes differ."; }
  });
}

/* The mention: eight seconds of work, a three-second deadline. Shown at double speed. */
function mention() {
  const lanes = $("#lanes"), thread = $("#thread"), ask = $("#ask"), crash = $("#crash"), SPAN = 15, WORK = 7, LEASE = 2;
  let queue = true, run = null, timer = 0;
  const bar = (lane, from, cls, text) => { const b = document.createElement("div"); b.className = "bar " + cls; b.textContent = text; b.style.left = (from / SPAN) * 100 + "%"; lanes.querySelector(`[data-l=${lane}] .track`).append(b); return { b, from, to: null }; };
  const post = (who, text, cls = "") => { const p = document.createElement("p"); p.className = cls; p.innerHTML = `<b>${who}</b>`; p.append(text); thread.append(p); };
  const reset = () => { cancelAnimationFrame(timer); run = null; crash.disabled = true; ask.disabled = false; lanes.innerHTML = ["Slack", "Backend", "Worker"].map((l) => `<div class="lane" data-l="${l}"><span>${l}</span><div class="track">${l === "Slack" ? `<div class="limit" style="left:${(3 / SPAN) * 100}%"><b>3 s</b></div>` : ""}</div></div>`).join(""); thread.innerHTML = ""; post("Asha", "@bot why did checkout fail last night?"); };
  function start() {
    reset(); ask.disabled = true; let t = 0, last = performance.now(); const live = [], due = [], at = (s, f) => due.push({ s, f });
    const open = (...a) => { const x = bar(...a); live.push(x); return x; }, close = (x, s) => { x.to = s; };
    const ANSWER = "Two retries hit the same expired card token. Fix is in PR 214.";
    run = { crash: null };
    if (!queue) {
      const a = open("Slack", 0, "", "waiting"), h = open("Backend", 0, "", "asks the model");
      at(3, () => { close(a, 3); a.b.classList.add("bad"); a.b.textContent = "too late"; const again = open("Slack", 3.1, "", "sends it again"), h2 = bar("Worker", 3.1, "bad", "same job, second time"); live.push(h2); at(6.1, () => { close(again, 6.1); again.b.classList.add("bad"); }); at(3.1 + WORK, () => { close(h2, 3.1 + WORK); post("bot", ANSWER, "twice"); done("Two answers to one question."); }); });
      at(WORK, () => { close(h, WORK); post("bot", ANSWER); });
    } else {
      const a = open("Slack", 0, "ok", "got it"); a.b.style.minWidth = "max-content"; at(0.4, () => close(a, 0.4));
      const q = open("Backend", 0.3, "ok", "saved in the queue"); let w;
      const work = (s, label) => { w = open("Worker", s, "", label); const job = { s: s + WORK }; crash.disabled = false; run.end = job; at(job.s, () => { if (run.end !== job) return; close(w, job.s); close(q, job.s); w.b.classList.add("ok"); crash.disabled = true; post("bot", ANSWER); done("One question, one answer."); }); };
      at(0.6, () => work(0.6, "asks the model"));
      run.crash = () => { crash.disabled = true; run.end = null; close(w, t); w.b.classList.add("bad", "dead"); w.b.textContent = "crashed"; const s = Math.min(t + LEASE, SPAN - WORK); at(Math.max(s, t + 0.3), () => { work(t, "another worker picks it up"); crash.disabled = true; }); };
    }
    const done = (text) => { const p = document.createElement("p"); p.innerHTML = "<strong></strong>"; p.firstChild.textContent = text; thread.append(p); run.over = true; ask.disabled = false; };
    const tick = (now) => {
      t += Math.min(0.1, (now - last) / 1000) * 2; last = now;
      for (const d of due.slice()) if (t >= d.s) { due.splice(due.indexOf(d), 1); d.f(); }
      for (const x of live) x.b.style.width = ((Math.min(x.to ?? t, SPAN) - x.from) / SPAN) * 100 + "%";
      if (!run.over && t < SPAN + 2) timer = requestAnimationFrame(tick);
    };
    timer = requestAnimationFrame(tick);
  }
  ask.addEventListener("click", start); crash.addEventListener("click", () => run?.crash?.());
  pick($("#mention .pick"), (d) => { queue = d.q === "1"; reset(); }); reset();
}

/* The room, in centimetres. */
function room() {
  const svg = $("#plan"), W = 420, H = 340, NS = "http://www.w3.org/2000/svg", DOOR = { x: 0, y: 325, r: 85 }, CELL = 5, SHOULDER = 55;
  const P = [
    { id: "TV unit", x: 150, y: 4, w: 150, h: 40, c: "#ffc62b" }, { id: "Table", x: 175, y: 190, w: 100, h: 50, c: "#9ad4ff" },
    { id: "Sofa", x: 40, y: 246, w: 210, h: 90, c: "#b6f36b", back: 1 }, { id: "Armchair", x: 325, y: 170, w: 80, h: 80, c: "#d9c8ff" }];
  const mk = (t, a, to = svg) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); to.append(e); return e; };
  mk("rect", { class: "floor", x: 0, y: 0, width: W, height: H });
  mk("path", { class: "door", d: `M0 ${DOOR.y} L${DOOR.r} ${DOOR.y} A${DOOR.r} ${DOOR.r} 0 0 0 0 ${DOOR.y - DOOR.r} Z` });
  mk("line", { x1: 0, x2: 0, y1: DOOR.y - DOOR.r, y2: DOOR.y, stroke: "#fff", "stroke-width": 8 });
  for (const p of P) {
    p.g = mk("g", { class: "piece", tabindex: 0, role: "button", "aria-label": p.id + ". Move with the arrow keys." });
    p.r = mk("rect", { width: p.w, height: p.h, rx: 9, fill: p.c }, p.g);
    if (p.back) mk("rect", { y: p.h - 22, width: p.w, height: 22, rx: 9, fill: "none" }, p.g);
    mk("text", { x: p.w / 2, y: (p.back ? p.h - 22 : p.h) / 2 }, p.g).textContent = p.id;
  }
  const [tv, table, sofa, chair] = P, hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const inSwing = (p) => { const dx = Math.max(p.x, 0), dy = Math.max(0, DOOR.y - (p.y + p.h)); return p.y < DOOR.y && Math.hypot(dx, dy) < DOOR.r; };
  function walk() {
    const nx = W / CELL, ny = H / CELL, r = SHOULDER / 2, ok = new Uint8Array(nx * ny); let total = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL; if (x < r || y < r || x > W - r || y > H - r) continue; if (P.some((p) => x > p.x - r && x < p.x + p.w + r && y > p.y - r && y < p.y + p.h + r)) continue; ok[j * nx + i] = 1; total++; }
    let start = -1, best = 1e9; ok.forEach((v, k) => { if (v) { const d = Math.hypot((k % nx) * CELL, ((k / nx) | 0) * CELL - (DOOR.y - DOOR.r / 2)); if (d < best) { best = d; start = k; } } });
    if (start < 0 || best > DOOR.r) return 0;
    const q = [start]; ok[start] = 2; let n = 0; while (q.length) { const k = q.pop(), i = k % nx; n++; for (const m of [i ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (ok[m] === 1) { ok[m] = 2; q.push(m); } } return n / total;
  }
  function judge() {
    const bad = new Set(), out = [], rule = (ok, text, ...who) => { out.push([ok, text]); if (!ok) who.forEach((p) => bad.add(p)); };
    const clash = []; P.forEach((a, i) => P.slice(i + 1).forEach((b) => { if (hit(a, b)) clash.push(a, b); }));
    rule(!clash.length, clash.length ? `${clash[0].id} and ${clash[1].id.toLowerCase()} overlap` : "Nothing overlaps", ...clash);
    const sw = P.filter(inSwing); rule(!sw.length, sw.length ? `${sw[0].id} blocks the door` : "The door opens fully", ...sw);
    const gap = Math.round(sofa.y - (table.y + table.h)), across = Math.min(sofa.x + sofa.w, table.x + table.w) - Math.max(sofa.x, table.x) > 0;
    rule(across && gap >= 40 && gap <= 100, !across || gap < 0 ? "The table isn't in front of the sofa" : `Sofa to table: ${gap} cm${gap < 40 ? ", needs 40" : gap > 100 ? ", out of reach" : ""}`, table);
    const view = Math.round(sofa.y - (tv.y + tv.h)), faces = Math.min(sofa.x + sofa.w, tv.x + tv.w) - Math.max(sofa.x, tv.x) > 0;
    rule(faces && view >= 120, !faces || view < 0 ? "The sofa doesn't face the TV" : `Sofa to TV: ${view} cm${view < 120 ? ", needs 120" : ""}`, tv);
    const c = Math.round(walk() * 100); rule(c >= 90, `You can reach ${c}% of the free floor${c < 90 ? ", needs 90%" : ""}`);
    P.forEach((p) => { p.g.setAttribute("transform", `translate(${p.x} ${p.y})`); p.g.classList.toggle("bad", bad.has(p)); });
    $("#verdict").replaceChildren(...out.map(([ok, t]) => { const li = document.createElement("li"), b = document.createElement("b"); b.textContent = ok ? "Pass" : "Fail"; if (!ok) li.className = "no"; li.append(b, t); return li; }));
  }
  const put = (p, x, y) => { p.x = clamp(Math.round(x), 0, W - p.w); p.y = clamp(Math.round(y), 0, H - p.h); judge(); };
  for (const p of P) {
    const cm = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); let grab = null;
    p.g.addEventListener("pointerdown", (e) => { const m = cm(e); grab = [m.x - p.x, m.y - p.y]; p.g.setPointerCapture(e.pointerId); });
    p.g.addEventListener("pointermove", (e) => { if (grab) { const m = cm(e); put(p, m.x - grab[0], m.y - grab[1]); } });
    p.g.addEventListener("pointerup", () => { grab = null; }); p.g.addEventListener("pointercancel", () => { grab = null; });
    p.g.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (d) { e.preventDefault(); put(p, p.x + d[0], p.y + d[1]); } });
  }
  judge();
}

/* Intents: naive Bayes over word counts, trained on the training file of the project. */
async function intents() {
  const { k, w } = await json("assets/intents.json"), names = k.map((n) => n.replace(/(?!^)([A-Z])/g, (c) => " " + c.toLowerCase())), root = $("#bars"), input = $("#say");
  root.innerHTML = names.map((n) => `<div class="b"><span>${n}</span><i></i><span></span></div>`).join("");
  const rows = [...root.children];
  const run = () => {
    const s = k.map(() => 0); let known = 0;
    for (const t of new Set(input.value.toLowerCase().match(/[a-z0-9']+/g))) if (Object.hasOwn(w, t)) { known++; w[t].forEach((v, i) => (s[i] += v / 10)); }
    const m = Math.max(...s), e = s.map((v) => Math.exp(v - m)), z = e.reduce((a, b) => a + b);
    rows.forEach((r, i) => { const p = known ? e[i] / z : 0; r.children[1].style.transform = `scaleX(${Math.max(0.004, p)})`; r.children[2].textContent = Math.round(p * 100) + "%"; r.classList.toggle("top1", known > 0 && s[i] === m); });
  };
  for (const t of ["will it rain in Pune tomorrow", "play some jazz from the sixties", "give this novel four stars", "when is the next movie at the cinema"]) { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.addEventListener("click", () => { input.value = t; run(); }); $("#tries").append(b); }
  input.addEventListener("input", run); run();
}

for (const f of [nameplate, pool, quiz, snapshot, mention, room, intents]) Promise.resolve().then(f).catch((e) => console.error(f.name, e));
