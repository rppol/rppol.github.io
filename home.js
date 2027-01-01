// The scenes of the front page. p runs from 0 to 1 while a section is pinned.
import { FW, clamp, mix, out, ramp, soft, span } from "/film.js";

export default function scenes({ view, quad, frame, bob, scatter }) {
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
  }
  // The whole stack is a tower. Its lights come on from the ground up, and then a lift stops at each floor.
  const FLOORS = ["gpu", "devops", "tuning", "inference", "mlops", "backend", "agents"].map((n) => "stack/" + n);
  const RUNS = { "stack/inference": [[[0.69, 0.51], [0.5, 0.655]], [1, 0.78, 0.32, 1], 0.021, 0.012], "stack/backend": [[[0.308, 0.385], [0.475, 0.26], [0.53, 0.265], [0.7, 0.385]], [1, 0.55, 0.25, 1], 0.014, 0.014] };
  function stack(p, time) {
    const v = p * 9, b = bob(time), zoom = v < 4 ? ramp(v, 0.72, 1.08) : 1 - ramp(v, 7.9, 8.24), c = v < 4 ? 0.87 : 0.2;
    if (v < 1.3 || v > 7.8) {
      const z = mix(1, 4.5, zoom * zoom), o = { w: FW * z, y: (c - 0.5) * 2 * z * zoom + b, alpha: 1 - ramp(zoom, 0.4, 0.85) };
      frame("stack/dark", o); frame("stack/lit", { ...o, ring: v > 4 ? undefined : [0.5, 1, ramp(v, 0.06, 0.62) * 1.15, 0.05] });
    }
    const f = clamp(v - 1, 0, 6.999), pos = Math.min(6, Math.floor(f) + ramp(f % 1, 0.84, 1)), on = ramp(v, 0.94, 1.16) * (1 - ramp(v, 7.84, 8));
    if (on) FLOORS.forEach((name, i) => {
      const d = i - pos, a = on * (1 - ramp(Math.abs(d), 0.35, 0.85)); if (a < 0.01) return;
      const Z = mix(0.55, 0.88, on), y = d * 2.1 + b; frame(name, { w: FW * Z, y, alpha: a });
      if (RUNS[name]) { const [path, tint, w, h] = RUNS[name]; for (let k = 0; k < 7; k++) { const q = ((time * 0.11 + k / 7) % 1) * (path.length - 1), s = q | 0, [x, yy] = at(mix(path[s][0], path[s + 1][0], q - s), mix(path[s][1], path[s + 1][1], q - s)), e = q / (path.length - 1); quad(null, { x: x * Z, y: yy * Z + y, w: w * FW * Z, h: h * 2 * Z, round: 0.012, tint, alpha: a * 0.85 * ramp(e, 0, 0.08) * (1 - ramp(e, 0.92, 1)) }); } }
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
  }
  function night(p, time) {
    const o = { w: FW * 1.16, y: bob(time) }; frame("mention/a", o);
    if (p < 0.74) frame("mention/b", { ...o, alpha: ramp(p, 0.3, 0.36) * (0.72 + 0.28 * Math.sin(time * 5)) * (1 - ramp(p, 0.62, 0.72)) });
    frame("mention/c", { ...o, alpha: ramp(p, 0.62, 0.74) });
  }
  const at = (cx, cy) => [(cx - 0.5) * FW, (0.5 - cy) * 2];
  function room(p, time) { const o = { w: FW * mix(0.7, 1.08, ramp(p, 0.62, 0.78)), y: bob(time) }; states([["atrium/1"], ["atrium/2", 0.28, 0.38], ["atrium/3", 0.64, 0.74]], p, o); }
  function words(p, time) {
    const Z = 0.64, r = ramp(p, 0.1, 0.4); frame("words", { w: FW * Z, alpha: 1 - ramp(p, 0.42, 0.46) });
    frame("arcs", { w: FW * Z, ring: [0.44, 0.5, r * 1.1, 0.16], alpha: r ? 1 - ramp(p, 0.76, 0.78) : 0, light: 1 + 0.08 * Math.sin(time * 2) * r }); frame("albert/rain", { w: FW * Z, alpha: ramp(p, 0.62, 0.74) });
  }
  const three = (id, z) => (p, t) => states([[id + "/a"], [id + "/b", 0.27, 0.37], [id + "/c", 0.63, 0.73]], p, { w: FW * z, y: bob(t) });
  /* Jobs */
  function hourglass(p, t) { const k = ramp(p, 0.2, 0.5), b = bob(t); frame("work/hourglass", { y: b, alpha: 1 - k }); frame("work/hourglass2", { y: b, alpha: k }); for (let i = 0; i < 26; i++) { const q = (t * 0.9 + i * 0.147) % 1, on = ramp(p, 0.16, 0.24) * (1 - ramp(p, 0.46, 0.54)); if (on) quad(null, { x: Math.sin(i * 7.3) * 0.012, y: mix(0.1, -0.5, q * q) + b, w: 0.011, h: 0.016, round: 0.005, tint: [0.45, 0.95, 0.6, 1], alpha: on }); } }
  const BLOCKS = [["b1", 0.4381, 0.3232, 0.1518, 1, -1], ["b2", 0.566, 0.2859, 0.146, -1, -1], ["b3", 0.4395, 0.7069, 0.1489, 1, 1], ["b4", 0.5744, 0.6578, 0.1232, -1, 1]];
  function blocks(p, t) {
    const k = ramp(p, 0.2, 0.5), b = bob(t); frame("work/mono", { y: b, alpha: 1 - ramp(p, 0.18, 0.26) });
    for (const i of [1, 0, 3, 2]) { const [n, cx, cy, w, dx, dy] = BLOCKS[i], [x, y] = at(cx, cy); quad("work/" + n, { x: x + dx * mix(0.022, -0.2, k), y: y + dy * mix(-0.02, 0.13, k) * -1 + b + Math.sin(t * 0.9 + i * 1.7) * 0.02 * k, w: w * FW, alpha: ramp(p, 0.16, 0.22), light: 1.5 }); }
  }
  function rack(p, t) {
    const k = ramp(p, 0.2, 0.5), gone = ramp(p, 0.18, 0.23); frame("work/rack", { y: bob(t), alpha: 1 - gone });
    if (gone) scatter(k, t, gone * (1 - ramp(p, 0.4, 0.56))); frame("work/cpu", { black: 1, y: bob(t), w: FW * 0.9, alpha: ramp(p, 0.3, 0.48) });
  }
  return [
    { need: ["macro", "chip"], draw: macro, x: 0 }, { need: ["stack/dark", "stack/lit", ...FLOORS], draw: stack, x: 0.68 },
    { need: ["chip", "pins", "board", "die", "lid", ...["a", "b", "c"].map((x) => "cybertron/hall-" + x)], draw: chip, x: 0.62 },
    { need: ["phone", ...SCREENS, ...[1, 2, 3, 4, 5, 6].map((i) => "card" + i)], draw: phone, x: 0.56 }, { need: ["lazarus/a", "lazarus/b", "lazarus/c"], draw: gpu, x: 0.6 },
    { need: ["mention/a", "mention/b", "mention/c"], draw: night, x: 0.56 }, { need: ["atrium/1", "atrium/2", "atrium/3"], draw: room, x: 0.66 }, { need: ["words", "arcs", "albert/rain"], draw: words, x: 0.56 },
    { need: ["harbinger/a", "harbinger/b", "harbinger/c"], draw: three("harbinger", 1.0), x: 0.6 }, { need: ["galen/a", "galen/b", "galen/c"], draw: three("galen", 1.12), x: 0.6 }, { need: ["hyperdrive/a", "hyperdrive/b", "hyperdrive/c"], draw: three("hyperdrive", 0.76), x: 0.64 },
    { need: ["work/hourglass", "work/hourglass2"], draw: hourglass, x: 0.56 }, { need: ["work/mono", ...BLOCKS.map((b) => "work/" + b[0])], draw: blocks, x: 0.56 }, { need: ["work/rack", "work/cpu"], draw: rack, x: 0.56, burst: true }];
}
