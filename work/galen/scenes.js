import { FW, mix, ramp, soft, span } from "/film.js";
import { box, card, font, text } from "/ui.js";

const TEAL = [0.35, 0.9, 0.86, 1], INK = [0.08, 0.13, 0.15, 1], TEAL_HEX = "#5fe0d6", RED_HEX = "#ff8a75", AMBER_HEX = "#ffc247", LOW = -0.05;

export default ({ view, quad, frame, screen, bob }) => {
  // A point of a frame, given in pixels of the 1000 x 563 picture.
  const at = (px, py, Z) => [(px / 1000 - 0.5) * FW * Z, (0.5 - py / 563) * 2 * Z];

  // A short label; two lines when the text has a "\n".
  function label(x, y, str, o = {}) {
    const lines = str.split("\n"), w = Math.max(...lines.map((l) => l.length)) * 34 + 70, h = lines.length * 74 + 40, tone = o.tone ?? TEAL_HEX;
    const name = screen("galen-l-" + str, w, h, str + tone, (g) => {
      box(g, 3, 3, w - 6, h - 6, 40, "rgba(13,16,23,0.92)", tone, 4); font(g, 62, 650);
      lines.forEach((l, i) => text(g, l, w / 2, 82 + i * 74, "#f2f4f8", "center"));
    });
    const wh = lines.length * 0.085 + 0.065;
    quad(name, { x, y, w: (wh * w) / h, alpha: o.alpha ?? 1 });
  }
  // A glowing dot on a curve from a to c, bent toward b.
  function spark(a, b, c, k, size, alpha) {
    const q = (i) => (1 - k) ** 2 * a[i] + 2 * k * (1 - k) * b[i] + k * k * c[i];
    quad(null, { x: q(0), y: q(1), w: size, h: size, round: size / 2, tint: TEAL, alpha: alpha * ramp(k, 0, 0.15) * (1 - ramp(k, 0.85, 1)) });
  }

  // The ward sits a little low, clear of the top bar.
  const ward = (Z, b) => (px, py) => { const [x, y] = at(px, py, Z); return [x, y + LOW + b]; };

  function hero(p, t) {
    const Z = 1.16, b = bob(t), P = ward(Z, b);
    frame("galen/traced", { w: FW * Z, y: LOW + b, light: 1 + 0.05 * Math.sin(t * 0.8) });
    for (let i = 0; i < 5; i++) spark(P(492, 320), P(575, 205), P(578, 372), (t * 0.35 + i / 5) % 1, 0.028, 0.9);
  }

  // The doctor asks; the robot climbs into the library.
  function ask(p, t) {
    const Z = 1.02, b = bob(t), go = ramp(p, 0.48, 0.66), P = ward(Z, b);
    frame("galen/ward", { w: FW * Z, y: LOW + b, alpha: 1 - go });
    frame("galen/search", { w: FW * Z, y: LOW + b, alpha: go, light: 1 + 0.08 * Math.sin(t * 2.1) });
    const send = ramp(p, 0.16, 0.22) * (1 - go);
    for (let i = 0; i < 4; i++) spark(P(465, 285), P(495, 250), P(525, 320), (t * 0.5 + i / 4) % 1, 0.035, send);
    for (let i = 0; i < 9 && go; i++) spark(P(505 + ((i * 53) % 150), 130 + ((i * 71) % 170)), P(620, 190), P(590, 285), (t * 0.4 + i * 0.111) % 1, 0.03, go);
    label(...P(395, 225), "the question", { alpha: ramp(p, 0.06, 0.14) * (1 - go) });
    label(...P(640, 165), "300M passages", { alpha: go });
  }

  // The robot holds two claims over the open book; a thread grows from each to its sentence.
  const BZ = 0.97, UP = 0.08;
  // card: caption, number, centre and tilt in the picture; then the quoted words and where they sit on the page.
  const CLAIMS = [["kidney value below", "45", 353, 206, 0.1, ["...below", "eGFR 45..."], 385, 408], ["kidney value", "30-59", 655, 206, -0.1, ["...eGFR", "30-59..."], 628, 408]];
  const X0 = -1.1, Y1 = 1, PX = 500; // the thread layer: its left and top edge in world units, and pixels per unit
  function book(p, t) {
    const b = bob(t), P = (px, py) => { const [x, y] = at(px, py, BZ); return [x, y + UP]; };
    frame("galen/hold", { w: FW * BZ, y: UP + b, light: 1.05 });
    const grow = CLAIMS.map((_, i) => Math.round(ramp(p, 0.14 + i * 0.14, 0.34 + i * 0.14) * 30)), deep = ramp(p, 0.52, 0.66);
    const W = 2.2, H = 2;
    const layer = screen("galen-threads", W * PX, H * PX, grow.join(), (g) => {
      const S = ([x, y]) => [(x - X0) * PX, (Y1 - y) * PX];
      g.strokeStyle = TEAL_HEX; g.lineWidth = 11; g.lineCap = "round"; g.shadowColor = TEAL_HEX; g.shadowBlur = 24;
      CLAIMS.forEach(([, , cx, , , , px, py], i) => {
        const k = grow[i] / 30; if (!k) return;
        const from = S(P(cx, 284)), end = S(P(px, py)), mid = [from[0], (from[1] + end[1]) / 2 + 30];
        g.beginPath(); g.moveTo(...from);
        for (let s = 1; s <= 24; s++) { const u = (s / 24) * k, q = (j) => (1 - u) ** 2 * from[j] + 2 * u * (1 - u) * mid[j] + u * u * end[j]; g.lineTo(q(0), q(1)); }
        g.stroke();
      });
      g.shadowBlur = 0;
      CLAIMS.forEach(([, , , , , quote, px, py], i) => {
        if (grow[i] < 29) return;
        const [x, y] = S(P(px, py)); font(g, 44, 700);
        const w = Math.max(...quote.map((l) => g.measureText(l).width)) + 36;
        box(g, x - w / 2, y - 58, w, 116, 14, TEAL_HEX); quote.forEach((l, j) => text(g, l, x, y - 10 + j * 50, "#06211f", "center"));
      });
    });
    quad(layer, { x: X0 + W / 2, y: Y1 - H / 2 + b, w: W });
    CLAIMS.forEach(([caption, number, cx, cy, tilt], i) => {
      const name = screen("galen-claim" + i, 430, 560, "claim", (g) => {
        const words = caption.split(" "), lines = [words.slice(0, 2).join(" "), words.slice(2).join(" ")];
        font(g, 60, 600); lines.forEach((l, j) => text(g, l, 215, 120 + j * 72, "#37423e", "center"));
        font(g, 160, 750); text(g, number, 215, 420, "#0f6f69", "center");
      });
      const [x, y] = P(cx, cy);
      quad(name, { x, y: y + b, w: 0.43, rz: tilt, alpha: ramp(p, 0.02 + i * 0.05, 0.1 + i * 0.05) });
    });
    label(-0.55, -0.91 + b, "stored copy", { alpha: deep });
    label(0.55, -0.91 + b, "example", { tone: "#98a0b0" });
  }

  // A claim whose number is in the sentence passes; one whose number is not falls into the log tray.
  function claim(x, y, title, body, tone, alpha, h, rz = 0) {
    if (alpha < 0.01) return;
    const name = screen("galen-c-" + title, 660, 220, title, (g) => card(g, 660, 220, title, body, tone, 70));
    quad(name, { x, y, w: 0.5, h, alpha, rz });
  }
  function gate(p, t) {
    const Z = 0.74, b = bob(t), no = ramp(p, 0.62, 0.7), P = (px, py) => { const [x, y] = at(px, py, Z); return [x, y + b]; };
    frame("galen/gate", { w: FW * Z, y: b, alpha: 1 - no });
    frame("galen/gate-no", { w: FW * Z, y: b, alpha: no });
    // The cited sentence hangs over the arch; 45 is lit, and 40 finds nothing.
    const miss = p > 0.62;
    const strip = screen("galen-strip", 1300, 250, "strip" + miss, (g) => {
      box(g, 4, 4, 1292, 242, 40, "rgba(13,16,23,0.94)", TEAL_HEX, 5);
      font(g, 74, 600); const a = "...below eGFR ", w = g.measureText(a).width; font(g, 74, 750); const n = g.measureText("45").width + 36;
      const x = (1300 - w - n - 60) / 2; font(g, 74, 600); text(g, a, x, miss ? 105 : 152, "#f2f4f8");
      box(g, x + w, miss ? 35 : 82, n, 96, 18, TEAL_HEX); font(g, 74, 750); text(g, "45", x + w + 18, miss ? 105 : 152, "#06211f"); text(g, "...", x + w + n + 8, miss ? 105 : 152, "#f2f4f8");
      if (miss) { font(g, 66, 700); text(g, "no 40 in it", 650, 212, RED_HEX, "center"); }
    });
    quad(strip, { x: 0, y: 0.66 + b, w: 1.22, alpha: ramp(p, 0.02, 0.1) });
    const a = ramp(p, 0.08, 0.4), ax = mix(-0.75, 0, ramp(a, 0, 0.55)) + mix(0, 0.55, ramp(a, 0.55, 1)), ay = mix(0.36, 0, ramp(a, 0.1, 0.55));
    claim(ax, ay + b, "below 45", "in the sentence", TEAL_HEX, ramp(p, 0.04, 0.1), 0.167);
    const go = ramp(p, 0.48, 0.62), fall = soft(span(p, 0.72, 0.86)), [ex, ey] = P(500, 428);
    claim(mix(mix(-0.75, -0.46, go), ex, fall), mix(b, ey, fall * fall), "below 40", "not in the sentence", RED_HEX, ramp(p, 0.46, 0.52), mix(0.167, 0.12, fall), Math.sin(fall * 3.14) * -0.25);
    const [tx, ty] = P(500, 455);
    quad("galen/tray", { x: tx, y: ty, w: 0.202 * FW * Z, alpha: ramp(fall, 0.5, 0.9) });
    label(...P(500, 535), "logged, never shown", { alpha: ramp(p, 0.84, 0.9), tone: RED_HEX });
  }

  // Back in the ward: three ways to have no answer, each with its own picture.
  function silence(p, t) {
    const Z = 1.1, b = bob(t), one = ramp(p, 0.22, 0.3), two = ramp(p, 0.46, 0.56), P = ward(Z, b);
    const state = (name, alpha, light = 1) => alpha > 0 && frame(name, { w: FW * Z, y: LOW + b, alpha, light });
    state("galen/empty", 1 - one);
    state("galen/against", one * (1 - two));
    state("galen/fail", two, 1 + 0.07 * Math.sin(t * 7) * Math.sin(t * 2.3) * ramp(p, 0.6, 0.7));
    const [x, y] = P(635, 165);
    label(x, y, "no guideline\ncovers it", { alpha: 1 - ramp(p, 0.2, 0.25) });
    label(x, y, "advised\nagainst", { alpha: ramp(p, 0.27, 0.32) * (1 - ramp(p, 0.45, 0.5)), tone: AMBER_HEX });
    label(x, y, "search\nfailed", { alpha: ramp(p, 0.52, 0.57), tone: RED_HEX });
  }

  const CH = [500, 308, 746, 438]; // the new chapter in the 1000 x 563 picture
  // Two clocks: when the rule began, and when the library learned of it. A new chapter slides into the old book.
  function clocks(p, t) {
    const Z = 0.92, b = bob(t), slide = ramp(p, 0.52, 0.68), set = ramp(p, 0.68, 0.74), P = (px, py) => { const [x, y] = at(px, py, Z); return [x, y + b]; };
    frame("galen/clock", { w: FW * Z, y: b, alpha: 1 - set });
    frame("galen/clock2", { w: FW * Z, y: b, alpha: set });
    const [cx, cy] = P((CH[0] + CH[2]) / 2, (CH[1] + CH[3]) / 2);
    quad("galen/chapter", { x: cx + (1 - slide) * 0.18, y: cy + (1 - slide) * 0.42, w: ((CH[2] - CH[0]) / 1000) * FW * Z, rz: (1 - slide) * -0.16, alpha: ramp(p, 0.5, 0.55) * (1 - set) });
    [[407, 1.0, "rule began", 330, 0.08], [594, 3.9, "library learned", 680, 0.24]].forEach(([px, hour, name, lx, on]) => {
      const [x, y] = P(px, 187);
      for (const [a, len, w] of [[hour, 0.11, 0.018], [hour * 5 + t * 0.15, 0.15, 0.01]])
        quad(null, { x: x + (Math.sin(a) * len) / 2, y: y + (Math.cos(a) * len) / 2, w, h: len, round: w / 2, rz: -a, tint: INK });
      label(...P(lx, 62), name, { alpha: ramp(p, on, on + 0.08) });
    });
    const kept = ramp(p, 0.72, 0.8);
    label(...P(350, 538), "children's\nchapter stays", { alpha: kept, tone: "#e8dfc8" });
    label(...P(650, 538), "new chapter", { alpha: kept });
  }

  return [
    { need: ["galen/traced"], draw: hero, x: 0.6 },
    { need: ["galen/ward", "galen/search"], draw: ask, x: 0.6 },
    { need: ["galen/hold"], draw: book, x: 0.6 },
    { need: ["galen/gate", "galen/gate-no", "galen/tray"], draw: gate, x: 0.6 },
    { need: ["galen/empty", "galen/against", "galen/fail"], draw: silence, x: 0.6 },
    { need: ["galen/clock", "galen/clock2", "galen/chapter"], draw: clocks, x: 0.6 },
  ];
};
