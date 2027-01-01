import { FW, mix, ramp, soft, span } from "/film.js";
import { C, box, card, font, tagger, text } from "/ui.js";

const TEAL = [0.35, 0.9, 0.86, 1], INK = [0.08, 0.13, 0.15, 1], TEAL_HEX = "#5fe0d6", RED_HEX = "#ff8a75", AMBER_HEX = "#ffc247", LOW = -0.05;
const during = (p, a, b, c = 2, d = 3) => ramp(p, a, b) * (1 - ramp(p, c, d));

export default (kit) => {
  const { quad, frame, screen, bob } = kit, tag = tagger(kit);
  // A point of a frame, given in pixels of the 1000 x 563 picture.
  const at = (px, py, Z) => [(px / 1000 - 0.5) * FW * Z, (0.5 - py / 563) * 2 * Z];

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
    const ph = kit.view.asp < 1.15;
    tag("a doctor asks", P(453, 272), -0.4, 0.52, { alpha: ramp(p, 0.04, 0.2) });
    tag("its source sentence", P(580, 380), ph ? 0.08 : 0.2, -0.27, { color: TEAL_HEX, alpha: ramp(p, 0.16, 0.32) });
  }

  // The doctor asks; the robot climbs into the library.
  function ask(p, t) {
    const Z = 1.02, b = bob(t), go = ramp(p, 0.48, 0.66), P = ward(Z, b);
    frame("galen/ward", { w: FW * Z, y: LOW + b, alpha: 1 - go });
    frame("galen/search", { w: FW * Z, y: LOW + b, alpha: go, light: 1 + 0.08 * Math.sin(t * 2.1) });
    const send = ramp(p, 0.14, 0.28) * (1 - go);
    for (let i = 0; i < 4; i++) spark(P(465, 285), P(495, 250), P(525, 320), (t * 0.5 + i / 4) % 1, 0.035, send);
    for (let i = 0; i < 9 && go; i++) spark(P(505 + ((i * 53) % 150), 130 + ((i * 71) % 170)), P(620, 190), P(590, 285), (t * 0.4 + i * 0.111) % 1, 0.03, go);
    const ph = kit.view.asp < 1.15;
    tag("the question", P(470, 280), -0.5, 0.52, { color: TEAL_HEX, alpha: during(p, 0.04, 0.18, 0.44, 0.58) });
    tag("300M passages", P(556, 100), 0.26, 0.17, { alpha: during(p, 0.2, 0.34, 0.5, 0.64) });
    tag("model proposes claims", P(583, 325), ph ? 0.12 : 0.2, -0.45, { color: TEAL_HEX, alpha: ramp(p, 0.62, 0.76) });
    tag("each names a passage", P(530, 200), ph ? -0.48 : -0.66, 0.44, { alpha: ramp(p, 0.74, 0.88) });
  }

  // The robot holds two claims over the open book; a thread grows from each to its sentence.
  const BZ = 0.97, UP = 0.08;
  // card: caption, number, centre and tilt in the picture; then the quoted words and where they sit on the page.
  const CLAIMS = [["kidney value below", "45", 353, 206, 0.1, ["...below", "eGFR 45..."], 385, 408], ["kidney value", "30-59", 655, 206, -0.1, ["...eGFR", "30-59..."], 628, 408]];
  const X0 = -1.1, Y1 = 1, PX = 500; // the thread layer: its left and top edge in world units, and pixels per unit
  function book(p, t) {
    const b = bob(t), P = (px, py) => { const [x, y] = at(px, py, BZ); return [x, y + UP]; };
    frame("galen/hold", { w: FW * BZ, y: UP + b, light: 1.05 });
    const grow = CLAIMS.map((_, i) => Math.round(ramp(p, 0.14 + i * 0.14, 0.34 + i * 0.14) * 30)), show = CLAIMS.map((_, i) => Math.round(ramp(p, 0.3 + i * 0.14, 0.44 + i * 0.14) * 20));
    const W = 2.2, H = 2;
    const layer = screen("galen-threads", W * PX, H * PX, grow.join() + show.join(), (g) => {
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
        if (!show[i]) return;
        g.globalAlpha = show[i] / 20;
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
      quad(name, { x, y: y + b, w: 0.43, rz: tilt, alpha: ramp(p, 0.02 + i * 0.05, 0.16 + i * 0.05) });
    });
    const ph = kit.view.asp < 1.15, top = (px, py) => { const [x, y] = P(px, py); return [x, y + b]; };
    tag("kidney test: eGFR", top(353, 125), ph ? -0.03 : -0.16, 0.14, { alpha: during(p, 0.08, 0.22, 0.34, 0.48) });
    tag("example values", top(655, 125), ph ? -0.03 : 0.09, 0.14, { color: C.muted, alpha: ramp(p, 0.14, 0.28) });
    tag("exact characters", top(385, 420), ph ? -0.14 : -0.4, -0.31, { color: TEAL_HEX, alpha: ramp(p, 0.38, 0.52) });
    tag("stored copy", top(690, 455), -0.1, -0.2, { alpha: ramp(p, 0.58, 0.72) });
  }

  // A claim whose number is in the sentence passes; one whose number is not falls into the log tray.
  function claim(x, y, title, body, tone, alpha, h, rz = 0) {
    if (alpha < 0.01) return;
    const name = screen("galen-c-" + title, 660, 220, title, (g) => card(g, 660, 220, title, body, tone, 70));
    quad(name, { x, y, w: 0.5, h, alpha, rz });
  }
  function gate(p, t) {
    const Z = 0.74, b = bob(t), no = ramp(p, 0.56, 0.72), P = (px, py) => { const [x, y] = at(px, py, Z); return [x, y + b]; };
    frame("galen/gate", { w: FW * Z, y: b, alpha: 1 - no });
    frame("galen/gate-no", { w: FW * Z, y: b, alpha: no });
    // The cited sentence hangs over the arch; 45 is lit, and 40 finds nothing.
    for (const [miss, alpha] of [[false, 1 - no], [true, no]]) {
      const strip = screen("galen-strip" + miss, 1300, 250, "strip", (g) => {
        box(g, 4, 4, 1292, 242, 40, "rgba(13,16,23,0.94)", TEAL_HEX, 5);
        font(g, 74, 600); const a = "...below eGFR ", w = g.measureText(a).width; font(g, 74, 750); const n = g.measureText("45").width + 36;
        const x = (1300 - w - n - 60) / 2; font(g, 74, 600); text(g, a, x, miss ? 105 : 152, "#f2f4f8");
        box(g, x + w, miss ? 35 : 82, n, 96, 18, TEAL_HEX); font(g, 74, 750); text(g, "45", x + w + 18, miss ? 105 : 152, "#06211f"); text(g, "...", x + w + n + 8, miss ? 105 : 152, "#f2f4f8");
        if (miss) { font(g, 66, 700); text(g, "no 40 in it", 650, 212, RED_HEX, "center"); }
      });
      quad(strip, { x: 0, y: 0.66 + b, w: 1.22, alpha: alpha * ramp(p, 0, 0.14) });
    }
    const a = ramp(p, 0.08, 0.4), ax = mix(-0.75, 0, ramp(a, 0, 0.55)) + mix(0, 0.55, ramp(a, 0.55, 1)), ay = mix(0.36, 0, ramp(a, 0.1, 0.55));
    claim(ax, ay + b, "below 45", "in the sentence", TEAL_HEX, ramp(p, 0.02, 0.16), 0.167);
    const go = ramp(p, 0.48, 0.62), fall = soft(span(p, 0.72, 0.86)), [ex, ey] = P(500, 428);
    claim(mix(mix(-0.75, -0.46, go), ex, fall), mix(b, ey, fall * fall), "below 40", "not in the sentence", RED_HEX, ramp(p, 0.44, 0.58), mix(0.167, 0.12, fall), Math.sin(fall * 3.14) * -0.25);
    const [tx, ty] = P(500, 455);
    quad("galen/tray", { x: tx, y: ty, w: 0.202 * FW * Z, alpha: ramp(p, 0.68, 0.84) });
    const ph = kit.view.asp < 1.15;
    tag("plain code checks", P(600, 215), ph ? 0.27 : 0.34, 0.16, { color: TEAL_HEX, alpha: during(p, 0.08, 0.22, 0.34, 0.48) });
    tag("logged as a failure", P(410, 465), ph ? -0.23 : -0.3, -0.23, { color: RED_HEX, alpha: ramp(p, 0.74, 0.88) });
    tag("doctor never sees it", P(790, 370), ph ? -0.3 : -0.2, -0.47, { alpha: ramp(p, 0.82, 0.96) });
  }

  // Back in the ward: three ways to have no answer, each with its own picture.
  function silence(p, t) {
    const Z = 1.1, b = bob(t), one = ramp(p, 0.22, 0.36), two = ramp(p, 0.46, 0.6), P = ward(Z, b);
    const state = (name, alpha, light = 1) => alpha > 0 && frame(name, { w: FW * Z, y: LOW + b, alpha, light });
    state("galen/empty", 1 - one);
    state("galen/against", one * (1 - two));
    state("galen/fail", two, 1 + 0.07 * Math.sin(t * 7) * Math.sin(t * 2.3) * ramp(p, 0.6, 0.74));
    const [x, y] = P(508, 285), up = (words, to, color, alpha) => tag(words, [x, y], to - x, 0.72 + b - y, { color, alpha });
    up("no guideline covers it", 0.42, C.text, 1 - ramp(p, 0.18, 0.32));
    up("advised against", -0.56, AMBER_HEX, during(p, 0.26, 0.4, 0.44, 0.56));
    up("search failed", 0.42, RED_HEX, ramp(p, 0.52, 0.66));
  }

  const CH = [500, 308, 746, 438]; // the new chapter in the 1000 x 563 picture
  // Two clocks: when the rule began, and when the library learned of it. A new chapter slides into the old book.
  function clocks(p, t) {
    const Z = 0.92, b = bob(t), slide = ramp(p, 0.52, 0.68), set = ramp(p, 0.66, 0.82), P = (px, py) => { const [x, y] = at(px, py, Z); return [x, y + b]; };
    frame("galen/clock", { w: FW * Z, y: b, alpha: 1 - set });
    frame("galen/clock2", { w: FW * Z, y: b, alpha: set });
    const [cx, cy] = P((CH[0] + CH[2]) / 2, (CH[1] + CH[3]) / 2);
    quad("galen/chapter", { x: cx + (1 - slide) * 0.18, y: cy + (1 - slide) * 0.42, w: ((CH[2] - CH[0]) / 1000) * FW * Z, rz: (1 - slide) * -0.16, alpha: ramp(p, 0.5, 0.64) * (1 - set) });
    [[407, 1.0, "rule began", -0.25, 0.04], [594, 3.9, "library learned", 0.25, 0.2]].forEach(([px, hour, name, dx, on]) => {
      const [x, y] = P(px, 187);
      for (const [a, len, w] of [[hour, 0.11, 0.018], [hour * 5 + t * 0.15, 0.15, 0.01]])
        quad(null, { x: x + (Math.sin(a) * len) / 2, y: y + (Math.cos(a) * len) / 2, w, h: len, round: w / 2, rz: -a, tint: INK });
      tag(name, P(px, 105), dx, 0.16, { color: TEAL_HEX, alpha: during(p, on, on + 0.14, 0.62, 0.76) });
    });
    const ph = kit.view.asp < 1.15;
    tag("children's chapter stays", P(360, 425), ph ? 0.05 : -0.1, -0.25, { color: "#e8dfc8", alpha: ramp(p, 0.72, 0.86) });
    tag("new chapter", P(640, 425), ph ? 0.04 : 0.1, -0.25, { color: TEAL_HEX, alpha: ramp(p, 0.8, 0.94) });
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
