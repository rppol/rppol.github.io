import { FW, clamp, mix, out, ramp, soft, span } from "/film.js";
import { C, box, font, tagger, text } from "/ui.js";

const SKY = [0.42, 0.74, 1, 1], OK = [0.5, 0.86, 0.58, 1], ORANGE = [1, 0.66, 0.32, 1], NO = [1, 0.47, 0.4, 1], GOLD = [1, 0.8, 0.25, 1], WOOD = [0.35, 0.37, 0.42, 1];
// Lines of hld/clips/raft-election.clip, as they stand in the file.
const SCRIPT = ["send A B+C+D+E", "fail A", 'set A "crashed"', "paint B orange", 'set B "candidate, term 2"', "paint B gold", 'set B "leader, term 2"'];
const PAGE = ["## 12. Interview", "## Questions", "", "**Q: What is cache", "avalanche?**", "**Short:** Many keys", "expiring together."];
const during = (p, a, b = 9, f = 0.14) => ramp(p, a, a + f) * (1 - ramp(p, b - f, b));
const SHOTS = ["phone", "lora/q-open", "lora/q-marked"];

export default (kit) => {
  const { view, quad, frame, screen, bob } = kit, tag = tagger(kit);
  // A point of a frame drawn z times as large, given as fractions from its top left corner.
  const at = (u, v, z) => [(u - 0.5) * FW * z, (0.5 - v) * 2 * z];
  // The body is a stack of slices, so it keeps its thickness when it turns. shots: [name, alpha].
  function phone(x, y, turn, k, shots, alpha = 1) {
    const N = 24;
    for (let i = 0; i < N; i++) {
      const q = i / (N - 1), l = 0.5 + 0.55 * Math.sin(Math.PI * q) ** 0.5;
      quad("phone", { w: 0.792 * k, x, y, z: (-0.085 + 0.083 * q) * k, ry: turn, alpha, light: i === N - 1 ? 1.35 : l, tint: i === N - 1 ? undefined : [1, 0.97, 0.92, 1] });
    }
    for (const [name, a] of shots) quad(name, { w: 0.716 * k, h: 0.716 * k * 2.164, x, y, z: 0.003 * k, ry: turn, round: 0.066 * k, alpha: alpha * a });
  }

  function hero(p, t) {
    phone(0, bob(t), Math.sin(t * 0.5) * 0.14 + mix(-0.16, 0.16, soft(p)), 0.96, [["s-today", 1]]);
    tag("ten a day", [0.34, 0.2 + bob(t)], 0.29, 0.28, { color: C.blue });
  }

  // Too much to read; then ten questions and five minutes; then one of them, answered.
  function daily(p, t) {
    const b = bob(t), lit = ramp(p, 0.36, 0.5), go = ramp(p, 0.66, 0.82), Z = mix(0.92, 0.16, go), x = 0, y = mix(0, -0.1, go) + b;
    const o = { w: FW * Z, x, y, light: 1.15 + 0.06 * Math.sin(t * 1.3) * lit, alpha: 1 - ramp(go, 0.6, 1) };
    if (go < 1) { frame("lora/pile", o); if (lit) frame("lora/pile-b", { ...o, alpha: o.alpha * lit }); }
    tag("1,600+ pages", [0, 0.48 + b], 0, 0.27, { color: C.yellow, alpha: during(p, 0.02, 0.42, 0.12) });
    tag("10 questions, 5 minutes", [0, 0.48 + b], 0, 0.27, { color: C.green, alpha: during(p, 0.42, 0.74, 0.1) });
    // Questions leave the stacks, one at a time, for the person's phone.
    const fly = lit * (1 - go);
    for (let i = 0; i < 4 && fly; i++) {
      const q = (t * 0.35 + i / 4) % 1, side = i % 2 ? 1 : -1, colour = [C.blue, C.green, C.yellow][i % 3];
      const card = screen("lora-ask" + (i % 3), 120, 84, colour, (g, w, h) => { box(g, 0, 0, w, h, 14, colour); font(g, 60, 800); text(g, "?", w / 2, 63, "#0d1017", "center"); });
      quad(card, { x: mix(side * 0.6, 0.06, q), y: mix(0.38, 0.02, q) + Math.sin(q * Math.PI) * 0.22 + b, w: 0.16 * (1 - q * 0.4), rz: side * (1 - q) * 0.5, alpha: fly * Math.sin(q * Math.PI) });
    }
    const marked = ramp(p, 0.8, 0.94);
    // Bigger on a narrow screen, so that the question can be read.
    const narrow = view.asp < 1.15;
    if (go) phone(0, mix(-0.5, narrow ? 0.08 : 0, out(go)) + b, Math.sin(t * 0.5) * 0.04, narrow ? 1.24 : 1.08, [["lora/q-open", 1], ["lora/q-marked", marked]], go);
    const edge = narrow ? 0.4 : 0.34;
    tag("question", [edge, 0.55 + b], 0.68 - edge, 0.14, { color: C.blue, alpha: during(p, 0.74, 9, 0.12) });
    tag("correct", [edge, -0.34 + b], 0.68 - edge, 0.12, { color: C.green, alpha: during(p, 0.84, 9, 0.1) });
    tag("and why", [edge, -0.58 + b], 0.68 - edge, -0.1, { alpha: during(p, 0.88, 9, 0.1) });
  }

  // One jar: one question. Each right answer fills it again, and it drains more slowly.
  function review(p, t) {
    const Z = 0.66, b = bob(t), Y = 0.1, miss = ramp(p, 0.68, 0.82);
    frame("lora/jar", { w: FW * Z, y: Y + b, light: 1.2 });
    const FILLS = [[0.07, 3.4], [0.22, 2], [0.42, 0.9], [0.57, 0.35]];
    let level = 0, n = 0;
    FILLS.forEach(([s, rate], i) => {
      if (p > s) { n = i + 1; level = mix(level, 1, ramp(p, s, s + 0.07)) * (p > s + 0.07 ? clamp(1 - (p - s - 0.07) * rate, 0.1, 1) : 1); }
      // A card drops into the open jar: that is a right answer.
      const q = span(p, s - 0.06, s);
      if (q > 0 && q < 1) quad(null, { x: at(0.5, 0, Z)[0], y: mix(0.95, 0, q * q) + b, w: 0.2, h: 0.13, round: 0.02, rz: (1 - q) * 0.6, tint: OK, alpha: ramp(q, 0, 0.3) * (1 - ramp(q, 0.8, 1)) });
    });
    level *= 1 - miss;
    const h = 0.68 * level, floor = at(0, 0.822, Z)[1] + Y + b;
    if (h > 0.004) {
      quad(null, { x: 0, y: floor + h / 2, w: 0.4, h, round: Math.min(0.07, h / 2), tint: SKY, alpha: 0.55 });
      quad(null, { x: 0, y: floor + h + Math.sin(t * 2) * 0.004, w: 0.39, h: 0.016, round: 0.008, tint: [0.8, 0.92, 1, 1], alpha: 0.9 });
    }
    // Leaves of a calendar: the gap from one to the next is the wait.
    const gaps = (count, lost, alpha) => {
      if (!count || alpha < 0.01) return;
      const strip = screen("lora-gaps" + count + lost, 1200, 190, "gaps", (g) => {
        const X = [50, 230, 470, 780, 1150], DAYS = ["1 day", "3 days", "8 days", "23 days"], tone = lost ? C.yellow : C.blue;
        for (let i = 0; i <= count; i++) {
          if (i) { g.fillStyle = tone; g.fillRect(X[i - 1] + 40, 62, X[i] - X[i - 1] - 80, 6); font(g, 48, 650); text(g, DAYS[i - 1], (X[i - 1] + X[i]) / 2, 160, lost ? C.yellow : C.text, "center"); }
          box(g, X[i] - 34, 30, 68, 72, 10, "#e9ebf0"); box(g, X[i] - 34, 30, 68, 20, 8, tone);
        }
      });
      quad(strip, { x: 0.02, y: -0.72 + b, w: 1.8, alpha });
    };
    const grown = n ? ramp(p, FILLS[n - 1][0], FILLS[n - 1][0] + 0.14) : 0;
    gaps(n - 1, false, 1 - miss); gaps(n, false, grown * (1 - miss)); gaps(1, true, miss);
    const mouth = [0, 0.5 + b];
    tag("a memory drains", mouth, 0, 0.26, { color: C.blue, alpha: during(p, 0.04, 0.38, 0.12) });
    tag("each time it drains slower", mouth, 0, 0.26, { color: C.blue, alpha: during(p, 0.38, 0.72, 0.12) });
    tag("missed: back to 1 day", mouth, 0, 0.26, { color: C.yellow, alpha: during(p, 0.72, 9, 0.12) });
    tag("right answer", [-0.08, 0.5 + b], -0.52, -0.14, { color: C.green, alpha: during(p, 0.12, 0.44) });
    tag("the wait grows", [0.56, -0.6 + b], 0.04, 0.26, { alpha: during(p, 0.4, 0.74) });
  }

  // A page goes into the press and comes out as a question card.
  function bank(p, t) {
    const Z = 0.62, b = bob(t), Y = -0.48, stop = ramp(p, 0.68, 0.82), feed = ramp(p, 0.08, 0.22), made = ramp(p, 0.2, 0.33);
    frame("lora/machine", { w: FW * Z, y: Y + b, light: 1.2, tint: [1, 0.55, 0.5, stop] });
    const slot = at(0.417, 0.346, Z), exit = at(0.658, 0.33, Z);
    const page = screen("lora-page", 460, 520, "page", (g, w, h) => {
      box(g, 0, 0, w, h, 22, "#e9ebf0"); font(g, 34, 600, true);
      PAGE.forEach((l, i) => text(g, l, 30, 70 + i * 62, l.startsWith("##") ? "#1d5f99" : "#14171d"));
    });
    // The other pages send one answer each.
    const SHEETS = [[-0.76, 0.56, 0], [-0.4, 0.14, 2], [-0.16, 0.62, 3]], OPTIONS = ["Keys for nothing", "Many keys expire at once", "Refill with a lock", "Delete from the log"];
    const option = (g, i, y, right, other) => {
      box(g, 24, y, 412, 76, 18, right ? "#1d3a28" : other ? "#5a4210" : C.bg, right ? C.green : other ? C.yellow : C.line, other ? 7 : 3);
      font(g, 31, 550); text(g, OPTIONS[i], 46, y + 49, right ? C.green : other ? C.yellow : C.text);
    };
    const card = screen("lora-card", 460, 520, "card", (g, w) => {
      box(g, 0, 0, w, 520, 26, C.panel, C.line, 4); font(g, 36, 650); text(g, "What is cache", 30, 62); text(g, "avalanche?", 30, 108);
      OPTIONS.forEach((o, i) => option(g, i, 140 + i * 92, i === 1));
    });
    // It slides down into the left slot and shrinks there; the card grows out of the right one.
    quad(page, { x: mix(-0.52, slot[0], feed), y: mix(0.31, slot[1] + Y, feed) + b, w: 0.66 * (1 - 0.75 * feed), alpha: 1 - ramp(feed, 0.8, 1), rz: mix(0.04, 0, feed) });
    const cx = 0.6, cy = 0.31;
    if (made) quad(card, { x: mix(exit[0], cx, out(made)), y: mix(exit[1] + Y, cy, out(made)) + b, w: 0.72 * mix(0.25, 1, out(made)), alpha: ramp(made, 0, 0.2), rz: -0.03 });
    SHEETS.forEach(([, , row], i) => {
      const on = ramp(p, 0.43 + i * 0.03, 0.57 + i * 0.03); if (!on) return;
      const lit = screen("lora-option" + row, 460, 84, "lit", (g) => option(g, row, 4, false, true)), dy = (260 - (178 + row * 92)) * (0.72 / 460);
      quad(lit, { x: cx + 0.03 * dy, y: cy + dy + b, w: 0.72, alpha: on, rz: -0.03 });
    });
    SHEETS.forEach(([x, y, row], i) => {
      const on = ramp(p, 0.3 + i * 0.015, 0.44 + i * 0.015) * (1 - stop); if (!on) return;
      const sheet = screen("lora-sheet", 200, 250, "sheet", (g, w, h) => { box(g, 0, 0, w, h, 14, "#c9ced8"); for (let l = 0; l < 7; l++) box(g, 24, 30 + l * 30, l % 3 ? 150 : 110, 9, 4, l === 3 ? "#d9a021" : "#6a7282"); });
      quad(sheet, { x, y: y + b, w: 0.24, alpha: on, rz: (i - 1) * 0.08 });
      const q = span(p, 0.39 + i * 0.03, 0.44 + i * 0.03), ty = cy + (0.36 - (178 + row * 92) / 460 * 0.72 + 0.05);
      if (q > 0 && q < 1) quad(null, { x: mix(x, cx, soft(q)), y: mix(y, ty, soft(q)) + Math.sin(q * Math.PI) * 0.16 + b, w: 0.2, h: 0.05, round: 0.02, tint: GOLD, alpha: ramp(q, 0, 0.3) * (1 - ramp(q, 0.7, 1)) });
    });
    if (stop) {
      // The tray has a hole where the new topic should be, and the next card sticks in the slot.
      const tray = screen("lora-tray", 640, 190, "tray", (g, w, h) => {
        box(g, 0, 0, w, h, 24, C.panel, C.line, 4);
        for (let i = 0; i < 5; i++) { const x = 28 + i * 122; if (i === 2) { g.setLineDash([16, 12]); box(g, x, 28, 98, 134, 12, null, C.red, 6); g.setLineDash([]); } else box(g, x, 28, 98, 134, 12, "#e9ebf0"); }
      });
      quad(tray, { x: -0.4, y: 0.42 + b, w: 0.95, alpha: stop });
      const half = screen("lora-half", 460, 250, "half", (g, w, h) => { box(g, 0, 0, w, h, 26, "#e9ebf0"); for (let l = 0; l < 4; l++) box(g, 40, 44 + l * 50, l % 2 ? 300 : 370, 16, 8, "#6a7282"); });
      quad(half, { x: exit[0], y: exit[1] + Y + 0.1 + Math.sin(t * 22) * 0.004 + b, w: 0.34, rz: -0.22, alpha: stop });
    }
    tag("a study page", [-0.52, 0.62 + b], 0, 0.15, { color: C.blue, alpha: 1 - ramp(p, 0.1, 0.24) });
    tag("a question card", [0.35, 0.68 + b], -0.25, 0.09, { color: C.green, alpha: during(p, 0.22, 0.46, 0.1) });
    tag("3 wrong answers", [0.35, 0.68 + b], -0.25, 0.09, { color: C.yellow, alpha: during(p, 0.46, 0.76, 0.1) });
    tag("nearby pages", [-0.4, 0.02 + b], -0.2, -0.16, { alpha: during(p, 0.42, 0.72) });
    tag("topic not wired in", [-0.4, 0.5 + b], 0, 0.26, { color: C.red, alpha: during(p, 0.76) });
    tag("extract.py", [-0.42, -0.6 + b], -0.22, 0.25, { alpha: during(p, 0.05, 0.74) });
    tag("build stopped", [-0.42, -0.6 + b], -0.16, 0.25, { color: C.red, alpha: during(p, 0.74) });
  }

  // The script is read line by line, and the model on the stage does what the line says.
  function clips(p, t) {
    const Z = 1.02, b = bob(t), Y = -0.06, on = ramp(p, 0.36, 0.5);
    frame("lora/set", { w: FW * Z, y: Y + b, light: 1.2 });
    if (on) frame("lora/set-on", { w: FW * Z, y: Y + b, light: 1.3, alpha: on });
    const STEPS = [0.46, 0.56, 0.62, 0.68, 0.73, 0.8, 0.85];
    const sheet = screen("lora-script", 600, 500, "script", (g, w, h) => {
      box(g, 0, 0, w, h, 22, "#e9ebf0"); font(g, 36, 600, true);
      SCRIPT.forEach((l, i) => text(g, l, 24, 63 + i * 66, "#14171d"));
    });
    quad(sheet, { x: -0.6, y: 0.38 + b, w: 0.6, rz: 0.03 });
    // The marker glides down to the line that runs.
    const line = Math.max(0, STEPS.reduce((sum, s) => sum + ramp(p, s - 0.02, s + 0.03), -1)), dy = (199 - line * 66) * 0.001;
    quad(null, { x: -0.6 - 0.03 * dy, y: 0.38 + dy + b, w: 0.576, h: 0.058, round: 0.01, rz: 0.03, tint: GOLD, alpha: 0.4 * ramp(p, 0.43, 0.5) });
    tag("a text script", [-0.6, 0.62 + b], 0, 0.15, { color: C.blue, alpha: ramp(p, 0.04, 0.18) });
    tag("five servers", [0.4, 0.06 + b], 0.06, 0.58, { color: C.green, alpha: ramp(p, 0.4, 0.54) });
    if (!on) return;
    // name: [centre u, centre v, width, height] of a server in the picture.
    const S = { A: [0.585, 0.511, 0.027, 0.096], B: [0.545, 0.556, 0.041, 0.104], C: [0.645, 0.526, 0.035, 0.09], D: [0.523, 0.526, 0.035, 0.09], E: [0.622, 0.556, 0.041, 0.104] };
    const spot = (k) => { const [x, y] = at(S[k][0], S[k][1], Z); return [x, y + Y + b]; };
    const glow = (k, tint, alpha) => { const [x, y] = spot(k); quad(null, { x, y, w: S[k][2] * FW * Z, h: S[k][3] * 2 * Z, round: 0.018, tint, alpha: alpha * on }); };
    const dead = ramp(p, 0.54, 0.68), asks = ramp(p, 0.66, 0.8), leads = ramp(p, 0.8, 0.94);
    glow("A", GOLD, 0.55 * (1 - dead)); glow("A", NO, 0.3 * dead);
    const [ax, ay] = spot("A"); for (const r of [0.75, -0.75]) quad(null, { x: ax, y: ay, w: 0.22, h: 0.028, round: 0.014, rz: r, tint: NO, alpha: dead });
    glow("B", ORANGE, 0.6 * asks * (1 - leads)); glow("B", GOLD, 0.6 * leads);
    const send = (from, alpha) => {
      if (alpha < 0.01) return;
      for (const k of "ABCDE") {
        if (k === from || (k === "A" && from === "B")) continue;
        const q = (t * 0.7) % 1, [x0, y0] = spot(from), [x1, y1] = spot(k);
        quad(null, { x: mix(x0, x1, q), y: mix(y0, y1, q) + Math.sin(q * Math.PI) * 0.1, w: 0.06, h: 0.04, round: 0.008, tint: [1, 0.86, 0.5, 1], alpha: alpha * Math.sin(q * Math.PI) });
      }
    };
    send("A", on * (1 - ramp(p, 0.46, 0.6))); send("B", during(p, 0.64, 0.84, 0.08)); send("B", ramp(p, 0.84, 0.98));
    tag("A leads", spot("A"), 0.22, -0.42, { color: C.yellow, alpha: during(p, 0.42, 0.58, 0.08) });
    tag("A crashed", spot("A"), 0.22, -0.42, { color: C.red, alpha: during(p, 0.58) });
    tag("B asks for votes", spot("B"), -0.42, -0.36, { color: C.yellow, alpha: during(p, 0.66, 0.84, 0.08) });
    tag("B leads now", spot("B"), -0.32, -0.36, { color: C.yellow, alpha: during(p, 0.84, 9, 0.12) });
  }

  // Two inspectors. Two green marks and the clip goes out; one red mark and it goes back.
  function gate(p, t) {
    const Z = 0.8, b = bob(t), W = FW * Z, yes = during(p, 0.22, 0.58), no = ramp(p, 0.58, 0.72);
    frame("lora/judges", { w: W, y: b, light: 1.5 });
    if (yes > 0) frame("lora/judges-yes", { w: W, y: b, light: 1.5, alpha: yes });
    if (no > 0) frame("lora/judges-no", { w: W, y: b, light: 1.5, alpha: no });
    const REST = 0.2;
    // The clip on its easel, with the marks that it has.
    function clip(x, y, marks, alpha) {
      quad(null, { x, y: y - 0.23 + b, w: 0.4, h: 0.03, round: 0.012, tint: WOOD, alpha });
      quad("card1", { x, y: y + b, w: 0.34, round: 0.025, alpha, light: 1.25 });
      marks.forEach(([good, on], i) => {
        if (!on) return;
        const mark = screen(good ? "lora-ok" : "lora-no", 120, 120, "mark", (g) => {
          box(g, 4, 4, 112, 112, 56, good ? C.green : C.red); g.strokeStyle = "#0d1017"; g.lineWidth = 14; g.lineCap = "round"; g.beginPath();
          if (good) { g.moveTo(34, 62); g.lineTo(53, 82); g.lineTo(87, 42); } else { g.moveTo(40, 40); g.lineTo(80, 80); g.moveTo(80, 40); g.lineTo(40, 80); }
          g.stroke();
        });
        quad(mark, { x: x + (i ? 0.1 : -0.1), y: y - 0.1 + b, w: 0.15 * mix(1.7, 1, on), alpha: alpha * on });
      });
    }
    const stamped = ramp(p, 0.23, 0.31);
    if (p < 0.52) {
      const come = out(span(p, 0.05, 0.18)), leave = ramp(p, 0.4, 0.5);
      clip(0, mix(0.6, REST, come) + leave * 0.55, [[true, stamped], [true, ramp(p, 0.28, 0.36)]], ramp(p, 0.02, 0.16) * (1 - ramp(leave, 0.6, 1)));
    } else {
      // Down the left side, clear of the bench.
      const come = out(span(p, 0.52, 0.58)), left = ramp(p, 0.74, 0.84), down = ramp(p, 0.82, 0.94);
      clip(-left * 0.86, mix(0.6, REST, come) - down * 0.85, [[true, ramp(p, 0.61, 0.69)], [false, ramp(p, 0.65, 0.73)]], ramp(p, 0.52, 0.66));
    }
    const [lx] = at(0.278, 0, Z), [rx] = at(0.722, 0, Z);
    tag("facts", [lx, -0.3 + b], 0, -0.3, { alpha: ramp(p, 0.08, 0.22) });
    tag("picture", [rx, -0.3 + b], 0, -0.3, { alpha: ramp(p, 0.08, 0.22) });
    tag("the clip", [-0.18, 0.2 + b], -0.4, 0.3, { color: C.blue, alpha: during(p, 0.06, 0.36) });
    tag("both right: it ships", [0.18, 0.3 + b], 0.26, 0.34, { color: C.green, alpha: during(p, 0.32, 0.58, 0.1) });
    tag("sent back: build fails", [0.18, 0.3 + b], 0.26, 0.34, { color: C.red, alpha: during(p, 0.66) });
  }

  // No signal up here, and the next question still gets its answer.
  function offline(p, t) {
    const Z = 0.8, b = bob(t), X = -0.36;
    frame("lora/window", { w: FW * Z, x: X, y: b - 0.06, light: 1.3 });
    const [wx, wy] = at(0.439, 0.47, Z);
    for (let i = 0; i < 3; i++) { const q = (t * 0.25 + i / 3) % 1; quad(null, { x: X + wx + mix(0.035, -0.035, q), y: wy - 0.06 + (i - 1) * 0.04 + b, w: 0.05, h: 0.012, round: 0.006, tint: [0.75, 0.85, 1, 1], alpha: 0.55 * Math.sin(q * Math.PI) }); }
    const up = ramp(p, 0.36, 0.52);
    if (up) phone(0.58, b, Math.sin(t * 0.5) * 0.05, 0.72, [["lora/q-open", 1], ["lora/q-marked", ramp(p, 0.66, 0.82)]], up);
    tag("no signal", [X + wx, wy + 0.06 + b], -0.08, 0.66, { color: C.red, alpha: ramp(p, 0.05, 0.19) });
    tag("all in one app", [0.58, 0.52 + b], 0, 0.23, { color: C.blue, alpha: during(p, 0.44) });
    tag("progress stays here", [0.48, -0.52 + b], -0.08, -0.18, { color: C.green, alpha: ramp(p, 0.72, 0.86) });
  }

  return [
    { need: ["phone", "s-today"], draw: hero, x: 0.6 }, { need: [...SHOTS, "lora/pile", "lora/pile-b"], draw: daily, x: 0.58 }, { need: ["lora/jar"], draw: review, x: 0.6 },
    { need: ["lora/machine"], draw: bank, x: 0.58 }, { need: ["lora/set", "lora/set-on"], draw: clips, x: 0.6 },
    { need: ["card1", "lora/judges", "lora/judges-yes", "lora/judges-no"], draw: gate, x: 0.6 }, { need: [...SHOTS, "lora/window"], draw: offline, x: 0.58 }];
};
