import { FW, clamp, mix, out, ramp, soft, span } from "/film.js";
import { C, box, font, text } from "/ui.js";

const SKY = [0.42, 0.74, 1, 1], OK = [0.5, 0.86, 0.58, 1], ORANGE = [1, 0.66, 0.32, 1], NO = [1, 0.47, 0.4, 1], GOLD = [1, 0.8, 0.25, 1], WOOD = [0.35, 0.37, 0.42, 1];
// Lines of hld/clips/raft-election.clip, as they stand in the file.
const SCRIPT = ["send A B+C+D+E", "fail A", 'set A "crashed"', "paint B orange", 'set B "candidate, term 2"', "paint B gold", 'set B "leader, term 2"'];
const PAGE = ["## 12. Interview", "## Questions", "", "**Q: What is cache", "avalanche?**", "**Short:** Many keys", "expiring together."];
const SHOTS = ["phone", "lora/q-open", "lora/q-marked"];

export default ({ view, quad, frame, screen, bob }) => {
  // A point of a frame drawn z times as large, given as fractions from its top left corner.
  const at = (u, v, z) => [(u - 0.5) * FW * z, (0.5 - v) * 2 * z];
  function label(id, words, x, y, alpha, color = C.text) {
    if (alpha < 0.01) return;
    const w = words.length * 27 + 56, h = 84;
    quad(screen("lora-label-" + id, w, h, words + color, (g) => { box(g, 2, 2, w - 4, h - 4, 40, "rgba(13,16,23,0.92)", C.line, 3); font(g, 46, 650); text(g, words, w / 2, 58, color, "center"); }), { x, y, w: w * 0.0016, alpha });
  }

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
  }

  // Too much to read; then ten questions and five minutes; then one of them, answered.
  function daily(p, t) {
    const b = bob(t), lit = ramp(p, 0.38, 0.48), go = ramp(p, 0.72, 0.82), Z = mix(0.92, 0.16, go), x = 0, y = mix(0, -0.1, go) + b;
    const o = { w: FW * Z, x, y, light: 1.15 + 0.06 * Math.sin(t * 1.3) * lit, alpha: 1 - ramp(go, 0.6, 1) };
    if (go < 1) { frame("lora/pile", o); if (lit) frame("lora/pile-b", { ...o, alpha: o.alpha * lit }); }
    label("pile", "1,600+ pages", 0, 0.74 + b, ramp(p, 0.04, 0.12) * (1 - ramp(p, 0.36, 0.41)), C.yellow);
    label("ten", "10 questions, 5 minutes", 0, 0.74 + b, ramp(p, 0.42, 0.47) * (1 - go), C.green);
    // Questions leave the stacks, one at a time, for the person's phone.
    const fly = lit * (1 - go);
    for (let i = 0; i < 4 && fly; i++) {
      const q = (t * 0.35 + i / 4) % 1, side = i % 2 ? 1 : -1, colour = [C.blue, C.green, C.yellow][i % 3];
      const card = screen("lora-ask" + (i % 3), 120, 84, colour, (g, w, h) => { box(g, 0, 0, w, h, 14, colour); font(g, 60, 800); text(g, "?", w / 2, 63, "#0d1017", "center"); });
      quad(card, { x: mix(side * 0.6, 0.06, q), y: mix(0.38, 0.02, q) + Math.sin(q * Math.PI) * 0.22 + b, w: 0.16 * (1 - q * 0.4), rz: side * (1 - q) * 0.5, alpha: fly * Math.sin(q * Math.PI) });
    }
    const marked = ramp(p, 0.89, 0.92);
    // Bigger on a narrow screen, so that the question can be read.
    const narrow = view.asp < 1.15;
    if (go) phone(0, mix(-0.5, narrow ? 0.08 : 0, out(go)) + b, Math.sin(t * 0.5) * 0.04, narrow ? 1.24 : 1.08, [["lora/q-open", 1], ["lora/q-marked", marked]], go);
  }

  // One jar: one question. Each right answer fills it again, and it drains more slowly.
  function review(p, t) {
    const Z = 0.66, b = bob(t), Y = 0.1, miss = ramp(p, 0.72, 0.77);
    frame("lora/jar", { w: FW * Z, y: Y + b, light: 1.2 });
    const FILLS = [[0.07, 3.4], [0.22, 2], [0.42, 0.9], [0.57, 0.35]];
    let level = 0, n = 0;
    FILLS.forEach(([s, rate], i) => {
      if (p > s) { n = i + 1; level = mix(level, 1, ramp(p, s, s + 0.04)) * (p > s + 0.04 ? clamp(1 - (p - s - 0.04) * rate, 0.1, 1) : 1); }
      // A card drops into the open jar: that is a right answer.
      const q = span(p, s - 0.06, s);
      if (q > 0 && q < 1) quad(null, { x: at(0.5, 0, Z)[0], y: mix(0.95, 0, q * q) + b, w: 0.2, h: 0.13, round: 0.02, rz: (1 - q) * 0.6, tint: OK });
    });
    level *= 1 - miss;
    const h = 0.68 * level, floor = at(0, 0.822, Z)[1] + Y + b, lost = miss > 0.5;
    if (h > 0.004) {
      quad(null, { x: 0, y: floor + h / 2, w: 0.4, h, round: Math.min(0.07, h / 2), tint: SKY, alpha: 0.55 });
      quad(null, { x: 0, y: floor + h + Math.sin(t * 2) * 0.004, w: 0.39, h: 0.016, round: 0.008, tint: [0.8, 0.92, 1, 1], alpha: 0.9 });
    }
    // Leaves of a calendar: the gap from one to the next is the wait.
    const count = lost ? 1 : n;
    if (count) {
      const strip = screen("lora-gaps", 1200, 190, `${count}${lost}`, (g) => {
        const X = [50, 230, 470, 780, 1150], DAYS = ["1 day", "3 days", "8 days", "23 days"], tone = lost ? C.yellow : C.blue;
        for (let i = 0; i <= count; i++) {
          if (i) { g.fillStyle = tone; g.fillRect(X[i - 1] + 40, 62, X[i] - X[i - 1] - 80, 6); font(g, 48, 650); text(g, DAYS[i - 1], (X[i - 1] + X[i]) / 2, 160, lost ? C.yellow : C.text, "center"); }
          box(g, X[i] - 34, 30, 68, 72, 10, "#e9ebf0"); box(g, X[i] - 34, 30, 68, 20, 8, tone);
        }
      });
      quad(strip, { x: 0.02, y: -0.72 + b, w: 1.8 });
    }
    label("memory", lost ? "missed: back to 1 day" : p > 0.38 ? "each time it drains slower" : "a memory drains", 0, 0.76 + b, ramp(p, 0.08, 0.14), lost ? C.yellow : C.blue);
  }

  // A page goes into the press and comes out as a question card.
  function bank(p, t) {
    const Z = 0.62, b = bob(t), Y = -0.48, stop = ramp(p, 0.72, 0.77), feed = ramp(p, 0.08, 0.22), made = ramp(p, 0.2, 0.33);
    frame("lora/machine", { w: FW * Z, y: Y + b, light: 1.2, tint: [1, 0.55, 0.5, stop] });
    const slot = at(0.417, 0.346, Z), exit = at(0.658, 0.33, Z);
    const page = screen("lora-page", 460, 520, "page", (g, w, h) => {
      box(g, 0, 0, w, h, 22, "#e9ebf0"); font(g, 34, 600, true);
      PAGE.forEach((l, i) => text(g, l, 30, 70 + i * 62, l.startsWith("##") ? "#1d5f99" : "#14171d"));
    });
    // The other pages send one answer each.
    const SHEETS = [[-0.76, 0.56, 0], [-0.4, 0.14, 2], [-0.16, 0.62, 3]], landed = SHEETS.map((_, i) => p > 0.43 + i * 0.03);
    const card = screen("lora-card", 460, 520, landed.join(), (g, w) => {
      box(g, 0, 0, w, 520, 26, C.panel, C.line, 4); font(g, 36, 650); text(g, "What is cache", 30, 62); text(g, "avalanche?", 30, 108);
      ["Keys for nothing", "Many keys expire at once", "Refill with a lock", "Delete from the log"].forEach((o, i) => {
        const y = 140 + i * 92, right = i === 1, other = landed[SHEETS.findIndex((s) => s[2] === i)];
        box(g, 24, y, w - 48, 76, 18, right ? "#1d3a28" : other ? "#5a4210" : C.bg, right ? C.green : other ? C.yellow : C.line, other ? 7 : 3);
        font(g, 31, 550); text(g, o, 46, y + 49, right ? C.green : other ? C.yellow : C.text);
      });
    });
    // It slides down into the left slot and shrinks there; the card grows out of the right one.
    quad(page, { x: mix(-0.52, slot[0], feed), y: mix(0.31, slot[1] + Y, feed) + b, w: 0.66 * (1 - 0.75 * feed), alpha: 1 - ramp(feed, 0.8, 1), rz: mix(0.04, 0, feed) });
    const cx = 0.6, cy = 0.31;
    if (made) quad(card, { x: mix(exit[0], cx, out(made)), y: mix(exit[1] + Y, cy, out(made)) + b, w: 0.72 * mix(0.25, 1, out(made)), alpha: ramp(made, 0, 0.2), rz: -0.03 });
    SHEETS.forEach(([x, y, row], i) => {
      const on = ramp(p, 0.36 + i * 0.015, 0.4 + i * 0.015) * (1 - stop); if (!on) return;
      const sheet = screen("lora-sheet", 200, 250, "sheet", (g, w, h) => { box(g, 0, 0, w, h, 14, "#c9ced8"); for (let l = 0; l < 7; l++) box(g, 24, 30 + l * 30, l % 3 ? 150 : 110, 9, 4, l === 3 ? "#d9a021" : "#6a7282"); });
      quad(sheet, { x, y: y + b, w: 0.24, alpha: on, rz: (i - 1) * 0.08 });
      const q = span(p, 0.39 + i * 0.03, 0.44 + i * 0.03), ty = cy + (0.36 - (178 + row * 92) / 460 * 0.72 + 0.05);
      if (q > 0 && q < 1) quad(null, { x: mix(x, cx, soft(q)), y: mix(y, ty, soft(q)) + Math.sin(q * Math.PI) * 0.16 + b, w: 0.2, h: 0.05, round: 0.02, tint: GOLD });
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
    label("md", "a study page", -0.52, 0.78 + b, 1 - ramp(p, 0.14, 0.22), C.blue);
    label("q", p > 0.42 ? "3 wrong answers" : "a question card", cx, 0.8 + b, ramp(p, 0.28, 0.33), p > 0.42 ? C.yellow : C.green);
    label("script", stop > 0.5 ? "build stopped" : "extract.py", 0, -0.91 + b, ramp(p, 0.05, 0.12), stop > 0.5 ? C.red : C.text);
  }

  // The script is read line by line, and the model on the stage does what the line says.
  function clips(p, t) {
    const Z = 1.02, b = bob(t), Y = -0.06, on = ramp(p, 0.38, 0.48);
    frame("lora/set", { w: FW * Z, y: Y + b, light: 1.2 });
    if (on) frame("lora/set-on", { w: FW * Z, y: Y + b, light: 1.3, alpha: on });
    const STEPS = [0.46, 0.56, 0.62, 0.68, 0.73, 0.8, 0.85], n = STEPS.filter((s) => p > s).length;
    const sheet = screen("lora-script", 600, 500, `${n}`, (g, w, h) => {
      box(g, 0, 0, w, h, 22, "#e9ebf0"); font(g, 36, 600, true);
      SCRIPT.forEach((l, i) => { if (i === n - 1) box(g, 12, 22 + i * 66, w - 24, 58, 10, "#ffd982"); text(g, l, 24, 63 + i * 66, i < n ? "#14171d" : "#7b8494"); });
    });
    quad(sheet, { x: -0.6, y: 0.38 + b, w: 0.6, rz: 0.03 });
    label("clip", "a text script", -0.6, -0.76 + b, ramp(p, 0.06, 0.14), C.blue);
    label("model", n >= 6 ? "B is the new leader" : n >= 4 ? "B asks for votes" : n >= 2 ? "A crashes" : "the animation", 0.46, 0.66 + b, on, n >= 6 ? C.yellow : n >= 4 ? C.yellow : n >= 2 ? C.red : C.green);
    if (!on) return;
    // name: [centre u, centre v, width, height] of a server in the picture.
    const S = { A: [0.585, 0.511, 0.027, 0.096], B: [0.545, 0.556, 0.041, 0.104], C: [0.645, 0.526, 0.035, 0.09], D: [0.523, 0.526, 0.035, 0.09], E: [0.622, 0.556, 0.041, 0.104] };
    const spot = (k) => { const [x, y] = at(S[k][0], S[k][1], Z); return [x, y + Y + b]; };
    const glow = (k, tint, alpha) => { const [x, y] = spot(k); quad(null, { x, y, w: S[k][2] * FW * Z, h: S[k][3] * 2 * Z, round: 0.018, tint, alpha }); };
    const tag = (k, words, colour, dy) => { const [x, y] = spot(k); label("tag" + k, words, x, y + dy, on, colour); };
    const from = n >= 6 ? "B" : n >= 4 ? "B" : n >= 2 ? null : "A";
    if (n < 2) { glow("A", GOLD, on * 0.55); tag("A", "A leader", C.yellow, 0.22); }
    else { const [ax, ay] = spot("A"); glow("A", NO, 0.3); for (const r of [0.75, -0.75]) quad(null, { x: ax, y: ay, w: 0.22, h: 0.028, round: 0.014, rz: r, tint: NO }); }
    if (n >= 4) { glow("B", n >= 6 ? GOLD : ORANGE, 0.6); tag("B", n >= 6 ? "B leader" : "B", C.yellow, -0.22); }
    if (from && n !== 5) for (const k of "ABCDE") {
      if (k === from || (k === "A" && from === "B")) continue;
      const q = (t * 0.7) % 1, [x0, y0] = spot(from), [x1, y1] = spot(k);
      quad(null, { x: mix(x0, x1, q), y: mix(y0, y1, q) + Math.sin(q * Math.PI) * 0.1, w: 0.06, h: 0.04, round: 0.008, tint: [1, 0.86, 0.5, 1], alpha: on * Math.sin(q * Math.PI) });
    }
  }

  // Two inspectors. Two green marks and the clip goes out; one red mark and it goes back.
  function gate(p, t) {
    const Z = 0.8, b = bob(t), W = FW * Z, yes = ramp(p, 0.22, 0.28) * (1 - ramp(p, 0.47, 0.52)), no = ramp(p, 0.58, 0.64);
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
    const stamped = ramp(p, 0.25, 0.29);
    if (p < 0.52) {
      const come = out(span(p, 0.05, 0.18)), leave = ramp(p, 0.4, 0.5);
      clip(0, mix(0.6, REST, come) + leave * 0.55, [[true, stamped], [true, ramp(p, 0.29, 0.33)]], ramp(p, 0.04, 0.1) * (1 - ramp(leave, 0.75, 1)));
    } else {
      // Down the left side, clear of the bench.
      const come = out(span(p, 0.52, 0.58)), left = ramp(p, 0.74, 0.84), down = ramp(p, 0.82, 0.94);
      clip(-left * 0.86, mix(0.6, REST, come) - down * 0.85, [[true, ramp(p, 0.62, 0.66)], [false, ramp(p, 0.65, 0.69)]], ramp(p, 0.52, 0.56));
    }
    const [lx] = at(0.278, 0, Z), [rx] = at(0.722, 0, Z);
    label("facts", "facts", lx, -0.62 + b, ramp(p, 0.08, 0.16), yes > 0.5 || no > 0.5 ? C.green : C.text);
    label("view", "picture", rx, -0.62 + b, ramp(p, 0.08, 0.16), yes > 0.5 ? C.green : no > 0.5 ? C.red : C.text);
    label("end", no > 0.5 ? "sent back: build fails" : "both right: it ships", 0, 0.72 + b, Math.max(ramp(p, 0.34, 0.4) * (1 - ramp(p, 0.5, 0.55)), ramp(p, 0.66, 0.72)), no > 0.5 ? C.red : C.green);
  }

  // No signal up here, and the next question still gets its answer.
  function offline(p, t) {
    const Z = 0.8, b = bob(t), X = -0.36;
    frame("lora/window", { w: FW * Z, x: X, y: b - 0.06, light: 1.3 });
    const [wx, wy] = at(0.439, 0.47, Z);
    for (let i = 0; i < 3; i++) { const q = (t * 0.25 + i / 3) % 1; quad(null, { x: X + wx + mix(0.035, -0.035, q), y: wy - 0.06 + (i - 1) * 0.04 + b, w: 0.05, h: 0.012, round: 0.006, tint: [0.75, 0.85, 1, 1], alpha: 0.55 * Math.sin(q * Math.PI) }); }
    const up = ramp(p, 0.38, 0.5);
    const pill = screen("lora-signal", 400, 96, "off", (g, w, h) => {
      box(g, 2, 2, w - 4, h - 4, 46, "rgba(13,16,23,0.92)", C.line, 3);
      for (let i = 0; i < 3; i++) box(g, 40 + i * 24, 58 - i * 16, 16, 18 + i * 16, 4, "#4d5566");
      g.strokeStyle = C.red; g.lineWidth = 8; g.beginPath(); g.moveTo(34, 24); g.lineTo(110, 78); g.stroke();
      font(g, 46, 650); text(g, "no signal", 136, 64, C.red);
    });
    quad(pill, { x: X, y: 0.8 + b, w: 0.62, alpha: ramp(p, 0.05, 0.14) });
    if (up) phone(0.58, b, Math.sin(t * 0.5) * 0.05, 0.72, [["lora/q-open", 1], ["lora/q-marked", ramp(p, 0.72, 0.76)]], up);
    label("kept", "progress saved on the phone", 0.24, -0.9 + b, ramp(p, 0.76, 0.84), C.green);
  }

  return [
    { need: ["phone", "s-today"], draw: hero, x: 0.6 }, { need: [...SHOTS, "lora/pile", "lora/pile-b"], draw: daily, x: 0.58 }, { need: ["lora/jar"], draw: review, x: 0.6 },
    { need: ["lora/machine"], draw: bank, x: 0.58 }, { need: ["lora/set", "lora/set-on"], draw: clips, x: 0.6 },
    { need: ["card1", "lora/judges", "lora/judges-yes", "lora/judges-no"], draw: gate, x: 0.6 }, { need: [...SHOTS, "lora/window"], draw: offline, x: 0.58 }];
};
