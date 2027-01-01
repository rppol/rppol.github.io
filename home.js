// The scenes of the front page. p runs from 0 to 1 while a section is pinned.
import { FW, clamp, mix, out, ramp, soft, span } from "/film.js";
import { C, tagger } from "/ui.js";

export default function scenes(kit) {
  const { view, quad, frame, bob, scatter } = kit, tag = tagger(kit);
  // A place in a picture that is drawn Z wide: [x, y] for a label.
  const spot = (u, v, Z, b = 0) => [(u - 0.5) * FW * Z, (0.5 - v) * 2 * Z + b], during = (p, a, b, c = 2, d = 3) => ramp(p, a, b) * (1 - ramp(p, c, d));
  function macro(h, time) {
    const up = view.asp < 1.15; frame("macro", { x: up ? -1.1 : 0, y: up ? 0.35 : 0, w: FW * (up ? 2.3 : 1) * mix(1.25, 0.8, soft(h)), alpha: 1 - ramp(h, 0.2, 0.42) });
    quad("chip", { w: 2.126 * mix(2.3, 1, out(span(h, 0.2, 1))), rz: mix(0.16, 0, soft(h)), y: bob(time), alpha: ramp(h, 0.3, 0.38), light: ramp(h, 0.3, 0.6) });
  }
  // Pictures of one place in several states: the next state fades in over the one before.
  const states = (names, p, o = {}) => names.forEach(([name, from, to, extra], i) => { const a = i ? ramp(p, from, to) : 1, next = names[i + 1]; if (a && !(next && p > next[2])) frame(name, { ...o, ...extra, alpha: a }); });
  function chip(p, time) {
    const e = soft(span(p, 0.06, 0.28)), d = e * 2, k = mix(1, 0.8, e), b = bob(time), gone = ramp(p, 0.33, 0.39);
    const layer = (name, w, y, move, extra) => quad(name, { w: w * k, y: (y + move * d) * k + b, alpha: 1 - gone, ...extra });
    if (p < 0.07) return quad("chip", { w: 2.126, y: b });
    if (gone < 1) {
      layer("pins", 2.126, -0.02, -0.25, { alpha: ramp(p, 0.07, 0.11) * (1 - gone) }); layer("board", 2.126, 0, -0.1);
      layer("die", 1.16, 0.05, 0.05, { light: 1 + ramp(p, 0.2, 0.3) * 0.4 }); layer("lid", 1.813, 0.046, 0.31);
      quad("chip", { w: 2.126, y: b, alpha: 1 - ramp(p, 0.07, 0.1) });
    }
    // Inside, the seven lanes are seven windows. All are busy, so the eighth visitor leaves at once.
    if (gone) { const o = { w: FW * 0.86 * mix(0.92, 1, gone), y: b }; frame("cybertron/hall-a", { ...o, alpha: gone * (1 - ramp(p, 0.52, 0.53)) }); frame("cybertron/hall-b", { ...o, alpha: ramp(p, 0.43, 0.5) * (1 - ramp(p, 0.8, 0.81)) }); frame("cybertron/hall-c", { ...o, alpha: ramp(p, 0.68, 0.78) }); }
    const s = (u, v) => spot(u, v, 0.86, b); tag("one lane for each request", [0.1, -0.02 + b], 0.3, -0.5, { color: C.blue, alpha: during(p, 0.22, 0.28, 0.31, 0.34) });
    tag("7 slots", s(0.53, 0.43), 0.18, 0.52, { color: C.green, alpha: during(p, 0.4, 0.48, 0.5, 0.54) }); tag("all 7 busy", s(0.53, 0.43), 0.18, 0.52, { color: C.yellow, alpha: ramp(p, 0.54, 0.6) }); tag("told at once: full", s(0.33, 0.62), -0.34, -0.3, { color: C.red, alpha: ramp(p, 0.74, 0.82) });
  }
  // One circuit board carries the whole stack. The camera follows the gold line from the GPUs to the agents, and then sees all of it.
  const PARTS = [
    ["GPUs", 0.219, 0.625, C.green, [["GPU servers", 0.238, 0.575, 0.28, 0.42], ["many models share a card", 0.205, 0.66, -0.1, -0.42]]],
    ["DevOps", 0.4, 0.7, C.blue, [["containers", 0.44, 0.716, 0.3, -0.3], ["more cranes under load", 0.41, 0.617, 0.14, 0.3]]],
    ["Fine-tuning", 0.348, 0.415, "#c9a2ff", [["large teacher", 0.36, 0.385, 0.34, 0.42], ["small students", 0.349, 0.447, -0.2, -0.5]]],
    ["MLOps", 0.508, 0.481, "#5fd8d0", [["release gate", 0.474, 0.465, -0.3, 0.46], ["every version kept", 0.536, 0.45, 0.24, 0.42]]],
    ["Inference", 0.677, 0.533, C.yellow, [["a batch of requests", 0.675, 0.565, -0.22, -0.48], ["answers at once", 0.703, 0.5, 0.2, 0.5]]],
    ["Backends", 0.606, 0.248, "#ff9a5c", [["four services", 0.607, 0.185, -0.36, 0.3], ["events between them", 0.612, 0.285, 0.22, -0.52]]],
    ["Agents", 0.777, 0.32, C.text, [["agents propose", 0.752, 0.3, -0.34, 0.36], ["a person approves", 0.818, 0.285, 0.05, 0.36]]]];
  const TRACE = [[560, 900], [620, 925], [680, 975], [740, 1005], [800, 1017], [865, 1014], [935, 1000], [1010, 960], [1062, 920], [1082, 885], [1072, 850], [1040, 820], [985, 795], [900, 772], [830, 755], [770, 725], [735, 690], [728, 655], [750, 630], [835, 590], [920, 568], [975, 560], [1030, 560], [1080, 570], [1130, 590], [1200, 670], [1290, 745], [1330, 770], [1390, 790], [1450, 796], [1520, 792], [1620, 760], [1700, 710], [1740, 680], [1748, 640], [1725, 605], [1670, 575], [1600, 555], [1520, 540], [1440, 520], [1385, 490], [1358, 455], [1350, 420], [1375, 395], [1450, 350], [1540, 335], [1600, 333], [1660, 335], [1730, 355], [1790, 385], [1840, 420]].map(([a, b]) => [a / 2400, b / 1350]);
  const LEGS = TRACE.slice(1).map((b, i) => Math.hypot((b[0] - TRACE[i][0]) * 1.78, b[1] - TRACE[i][1])), WAY = LEGS.reduce((a, b) => a + b);
  const along = (s) => { let d = s * WAY, i = 0; while (i < LEGS.length - 1 && d > LEGS[i]) d -= LEGS[i++]; const a = TRACE[i], b = TRACE[i + 1], t = d / LEGS[i]; return [mix(a[0], b[0], t), mix(a[1], b[1], t), Math.atan2(-(b[1] - a[1]), (b[0] - a[0]) * 1.78)]; };
  const curve = (n, t, k) => { const g = (i) => PARTS[clamp(i, 0, 6)][k], [a, b, c, d] = [g(n - 1), g(n), g(n + 1), g(n + 2)]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); };
  function board(p, time) {
    const v = p * 9, far = Math.max(1 - ramp(v, 0.45, 1.3), ramp(v, 7.7, 8.6)), t = clamp(v - 1.5, 0, 6), n = Math.min(5, t | 0), e = t - n, k = mix(e, ramp(e, 0.15, 0.85), 0.8);
    const up = view.asp < 1.15, Z = Math.exp(mix(Math.log(2.75 - 0.55 * Math.sin(Math.PI * k)), Math.log(up ? 0.6 : 0.64), far)), cx = mix(curve(n, k, 1), 0.5, far), cy = mix(curve(n, k, 2), 0.5, far);
    const on = (a, b) => [(a - cx) * FW * Z, (cy - b) * 2 * Z + bob(time)], [x, y] = on(0.5, 0.5), o = { w: FW * Z, x, y };
    if (far < 1) frame("whole", { ...o, light: 0.2 }); frame("whole", { ...o, ring: far > 0.98 ? undefined : [cx, cy, mix(0.06, 1.1, far * far), 0.17] });
    for (let i = 0; i < 44; i++) {
      const s = (i / 44 + time * 0.012) % 1, [a, b, turn] = along(s), [X, Y] = on(a, b), under = Math.min(...PARTS.map((q) => Math.hypot((a - q[1]) * 1.78, (b - q[2]) * 1.5))), near = Math.hypot((a - cx) * 1.78, b - cy);
      quad(null, { x: X, y: Y, w: 0.03 * Z, h: 0.007 * Z, round: 0.0035 * Z, rz: turn, tint: [1, 0.93, 0.72, 1], alpha: ramp(under, 0.1, 0.14) * ramp(s, 0, 0.03) * (1 - ramp(s, 0.97, 1)) * mix(1 - ramp(near, 0.16, 0.34), 1, far) });
    }
    PARTS.forEach(([name, a, b, color, tags], i) => {
      const all = far * Math.max(v < 4 ? ramp(v, 0.02 + i * 0.05, 0.16 + i * 0.05) : 0, v > 4 ? ramp(v, 8.1 + i * 0.05, 8.3 + i * 0.05) : 0), here = (1 - far) * (1 - ramp(Math.abs(v - 1.5 - i), 0.28, 0.46));
      tag(name, on(a, b - 0.05), 0, up ? [0.2, -0.34, 0.36, 0.52, -0.34, 0.22, 0.4][i] : 0.2, { color, alpha: all }); tags.forEach(([words, u, w, dx, dy]) => tag(words, on(u, w), dx, dy, { color, alpha: here }));
    });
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
    tag("ten questions a day", [0.33 * k, 0.45 + b], 0.32, 0.14, { color: C.blue, alpha: during(p, 0.3, 0.36, 0.42, 0.46) });
  }
  // The state of a running job travels from the GPU to the disk. The GPU dies, and then everything is back at once.
  const SOCKET = (i) => [0.632 + (i % 6) * 0.0408, 0.355 + ((i / 6) | 0) * 0.101], MEMORY = (i) => (i < 6 ? [0.235 + i * 0.0235, 0.315] : i < 12 ? [0.373, 0.37 + (i - 6) * 0.053] : i < 18 ? [0.235 + (i - 12) * 0.0235, 0.68] : [0.207, 0.36 + (i - 18) * 0.053]);
  function gpu(p, time) {
    const Z = 0.72, b = bob(time), o = { w: FW * Z, y: b }, save = span(p, 0.06, 0.34), dead = p > 0.4 && p < 0.7, flicker = span(p, 0.38, 0.42), back = span(p, 0.7, 0.76);
    frame("lazarus/a", { ...o, alpha: dead ? 0 : 1 }); frame("lazarus/b", { ...o, alpha: dead ? 0 : save === 1 ? 1 : 0, light: 1 + 0.9 * back * (1 - span(p, 0.76, 0.9)) - (flicker && flicker < 1 ? 0.5 + 0.5 * Math.sin(p * 900) : 0) });
    frame("lazarus/c", { ...o, alpha: dead ? 1 : 0 });
    if (save > 0 && save < 1) for (let i = 0; i < 24; i++) {
      const t = span(save, i * 0.026, 0.38 + i * 0.026), [ax, ay] = at(...MEMORY(i)), [bx, by] = at(...SOCKET(i)); if (!t) continue;
      const k = soft(t); quad(null, { x: mix(ax, bx, k) * Z, y: (mix(ay, by, k) + Math.sin(Math.PI * k) * 0.22 * (i % 2 ? 1 : -0.6)) * Z + b, w: 0.07 * Z, h: 0.088 * Z, round: 0.014, tint: [1, 0.66, 0.42, 1], light: 1.1 });
    }
    const s = (u, v) => spot(u, v, Z, b); tag("GPU memory", s(0.3, 0.31), 0.04, 0.34, { color: C.copper, alpha: during(p, 0.02, 0.08, 0.36, 0.4) }); tag("disk", s(0.78, 0.27), 0, 0.28, { alpha: ramp(p, 0.02, 0.08) });
    tag("the state moves over", s(0.5, 0.47), 0, -0.5, { color: C.copper, alpha: during(p, 0.14, 0.2, 0.3, 0.36) }); tag("power off", s(0.3, 0.5), 0, -0.62, { color: C.red, alpha: during(p, 0.42, 0.47, 0.66, 0.7) }); tag("same state, hot", s(0.3, 0.31), 0.04, 0.34, { color: C.green, alpha: ramp(p, 0.78, 0.86) });
  }
  function night(p, time) {
    const o = { w: FW * 1.16, y: bob(time) }; frame("mention/a", o);
    if (p < 0.74) frame("mention/b", { ...o, alpha: ramp(p, 0.3, 0.36) * (0.72 + 0.28 * Math.sin(time * 5)) * (1 - ramp(p, 0.62, 0.72)) });
    frame("mention/c", { ...o, alpha: ramp(p, 0.62, 0.74) });
    const s = (u, v) => spot(u, v, 1.16, bob(time)); tag("team asleep", s(0.41, 0.5), -0.3, 0.4, { alpha: during(p, 0.04, 0.12, 0.28, 0.32) }); tag("bot awake", s(0.53, 0.6), 0.42, -0.26, { color: C.green, alpha: during(p, 0.08, 0.16, 0.6, 0.66) });
    tag("a call comes in", s(0.4, 0.3), -0.2, 0.26, { color: C.red, alpha: during(p, 0.34, 0.4, 0.58, 0.64) }); tag("one answer, once", s(0.53, 0.6), 0.42, -0.26, { color: C.green, alpha: ramp(p, 0.74, 0.82) });
  }
  const at = (cx, cy) => [(cx - 0.5) * FW, (0.5 - cy) * 2];
  function room(p, time) { const o = { w: FW * mix(0.7, 1.08, ramp(p, 0.62, 0.78)), y: bob(time) }; states([["atrium/1"], ["atrium/2", 0.25, 0.41], ["atrium/3", 0.6, 0.78]], p, o);
    const s = (u, v) => spot(u, v, o.w / FW, o.y); tag("three agents", s(0.5, 0.52), 0.3, 0.44, { color: C.yellow, alpha: during(p, 0.06, 0.14, 0.24, 0.3) }); tag("blocks the door", s(0.34, 0.6), -0.1, -0.46, { color: C.red, alpha: during(p, 0.4, 0.46, 0.58, 0.64) });
    tag("fits, and you can walk", s(0.36, 0.62), -0.12, -0.3, { color: C.green, alpha: ramp(p, 0.8, 0.87) }); tag("under budget", s(0.44, 0.47), -0.2, 0.62, { color: C.green, alpha: ramp(p, 0.84, 0.91) }); }
  function words(p, time) {
    const Z = 0.64, r = ramp(p, 0.1, 0.4); frame("words", { w: FW * Z, alpha: 1 - ramp(p, 0.42, 0.46) });
    frame("arcs", { w: FW * Z, ring: [0.44, 0.5, r * 1.1, 0.16], alpha: r ? 1 - ramp(p, 0.76, 0.78) : 0, light: 1 + 0.08 * Math.sin(time * 2) * r }); frame("albert/rain", { w: FW * Z, alpha: ramp(p, 0.62, 0.74) });
    const s = (u, v) => spot(u, v, Z); tag("each word looks at the others", s(0.55, 0.22), 0, 0.26, { color: C.red, alpha: during(p, 0.36, 0.44, 0.58, 0.64) }); tag("wish: the weather", s(0.44, 0.15), -0.42, 0.16, { color: C.blue, alpha: ramp(p, 0.74, 0.81) }); tag("city: Pune", s(0.69, 0.24), 0.14, 0.34, { color: C.red, alpha: ramp(p, 0.79, 0.86) });
  }
  const three = (id, z, tags) => (p, t) => { states([[id + "/a"], [id + "/b", 0.23, 0.41], [id + "/c", 0.59, 0.77]], p, { w: FW * z, y: bob(t) }); for (const [words, u, v, dx, dy, color, ...when] of tags) tag(words, spot(u, v, z, bob(t)), dx, dy, { color, alpha: during(p, ...when) }); };
  const HARBINGER = [["all the coffee news", 0.44, 0.2, -0.16, 0.2, C.text, 0.05, 0.12, 0.22, 0.28], ["reads, never guesses", 0.53, 0.42, -0.5, 0.2, C.yellow, 0.4, 0.46, 0.58, 0.64], ["each claim has its quote", 0.57, 0.33, 0.3, 0.36, C.blue, 0.43, 0.49, 0.58, 0.64], ["the signal", 0.66, 0.2, 0.16, -0.4, C.red, 0.76, 0.83]];
  const GALEN = [["a doctor asks", 0.46, 0.53, -0.34, 0.5, C.text, 0.05, 0.12, 0.22, 0.28], ["the library", 0.62, 0.3, 0.22, 0.2, C.text, 0.08, 0.15, 0.58, 0.64], ["number, then its sentence", 0.57, 0.5, 0.14, -0.72, C.blue, 0.42, 0.48, 0.58, 0.64], ["nothing covers it: says so", 0.535, 0.56, 0.16, -0.62, C.yellow, 0.78, 0.85]];
  const HYPERDRIVE = [["processor", 0.25, 0.47, 0.06, 0.34, C.text, 0.05, 0.12, 0.66, 0.72], ["graphics card", 0.66, 0.3, 0, 0.26, C.yellow, 0.08, 0.15], ["the data stays here", 0.66, 0.5, 0.06, -0.42, C.yellow, 0.42, 0.48, 0.58, 0.64], ["new code: run it all again", 0.445, 0.57, -0.04, 0.52, C.green, 0.78, 0.85]];
  /* Jobs */
  function hourglass(p, t) { const k = ramp(p, 0.2, 0.5), b = bob(t); frame("work/hourglass", { y: b, alpha: 1 - k }); frame("work/hourglass2", { y: b, alpha: k }); for (let i = 0; i < 26; i++) { const q = (t * 0.9 + i * 0.147) % 1, on = ramp(p, 0.16, 0.24) * (1 - ramp(p, 0.46, 0.54)); if (on) quad(null, { x: Math.sin(i * 7.3) * 0.012, y: mix(0.1, -0.5, q * q) + b, w: 0.011, h: 0.016, round: 0.005, tint: [0.45, 0.95, 0.6, 1], alpha: on }); }
    tag("over 5 hours", [0.1, 0.22 + b], 0.56, 0.12, { alpha: during(p, 0.05, 0.12, 0.24, 0.32) }); tag("about a minute", [0.08, -0.62 + b], 0.56, 0.14, { color: C.green, alpha: ramp(p, 0.46, 0.54) }); }
  const BLOCKS = [["b1", 0.4381, 0.3232, 0.1518, 1, -1], ["b2", 0.566, 0.2859, 0.146, -1, -1], ["b3", 0.4395, 0.7069, 0.1489, 1, 1], ["b4", 0.5744, 0.6578, 0.1232, -1, 1]];
  function blocks(p, t) {
    const k = ramp(p, 0.2, 0.5), b = bob(t); frame("work/mono", { y: b, alpha: 1 - ramp(p, 0.18, 0.26) });
    for (const i of [1, 0, 3, 2]) { const [n, cx, cy, w, dx, dy] = BLOCKS[i], [x, y] = at(cx, cy); quad("work/" + n, { x: x + dx * mix(0.022, -0.2, k), y: y + dy * mix(-0.02, 0.13, k) * -1 + b + Math.sin(t * 0.9 + i * 1.7) * 0.02 * k, w: w * FW, alpha: ramp(p, 0.16, 0.22), light: 1.5 }); }
    tag("one monolith", [0.24, 0.3 + b], 0.36, 0.16, { alpha: during(p, 0.04, 0.1, 0.2, 0.28) }); tag("four services", [0, b], 0, 0, { color: C.blue, alpha: ramp(p, 0.46, 0.54) });
  }
  function rack(p, t) {
    const k = ramp(p, 0.2, 0.5), gone = ramp(p, 0.18, 0.23); frame("work/rack", { y: bob(t), alpha: 1 - gone });
    if (gone) scatter(k, t, gone * (1 - ramp(p, 0.4, 0.56))); frame("work/cpu", { black: 1, y: bob(t), w: FW * 0.9, alpha: ramp(p, 0.3, 0.48) });
    tag("GPU servers", [0.3, 0.4 + bob(t)], 0.4, 0.3, { color: C.copper, alpha: during(p, 0.03, 0.08, 0.18, 0.24) }); tag("the same work, no GPU", [0.02, 0.2 + bob(t)], 0.1, 0.46, { color: C.green, alpha: ramp(p, 0.52, 0.6) });
  }
  return [
    { need: ["macro", "chip"], draw: macro, x: 0 }, { need: ["whole"], draw: board, x: 0.56 },
    { need: ["chip", "pins", "board", "die", "lid", ...["a", "b", "c"].map((x) => "cybertron/hall-" + x)], draw: chip, x: 0.62 },
    { need: ["phone", ...SCREENS, ...[1, 2, 3, 4, 5, 6].map((i) => "card" + i)], draw: phone, x: 0.56 }, { need: ["lazarus/a", "lazarus/b", "lazarus/c"], draw: gpu, x: 0.6 },
    { need: ["mention/a", "mention/b", "mention/c"], draw: night, x: 0.56 }, { need: ["atrium/1", "atrium/2", "atrium/3"], draw: room, x: 0.66 }, { need: ["words", "arcs", "albert/rain"], draw: words, x: 0.56 },
    { need: ["harbinger/a", "harbinger/b", "harbinger/c"], draw: three("harbinger", 1.0, HARBINGER), x: 0.6 }, { need: ["galen/a", "galen/b", "galen/c"], draw: three("galen", 1.12, GALEN), x: 0.6 }, { need: ["hyperdrive/a", "hyperdrive/b", "hyperdrive/c"], draw: three("hyperdrive", 0.76, HYPERDRIVE), x: 0.64 },
    { need: ["work/hourglass", "work/hourglass2"], draw: hourglass, x: 0.56 }, { need: ["work/mono", ...BLOCKS.map((b) => "work/" + b[0])], draw: blocks, x: 0.56 }, { need: ["work/rack", "work/cpu"], draw: rack, x: 0.56, burst: true }];
}
