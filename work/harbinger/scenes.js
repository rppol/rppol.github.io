import { FW, clamp, mix, ramp, soft, span } from "/film.js";
import { C, box, font, text } from "/ui.js";

const RED = [0.85, 0.22, 0.18, 1], YELLOW = [0.95, 0.72, 0.18, 1], INK = [0.16, 0.1, 0.05, 1], COFFEE = [0.55, 0.31, 0.12, 1];

export default ({ quad, frame, screen, bob }) => {
  // The picture of the scene being drawn: its zoom and how far it is raised.
  let Z = 0.95, UP = 0;
  const stage = (z = 0.95, up = 0) => { Z = z; UP = up; };
  // A point of a picture, measured on a 1000 x 563 copy of it, in world units.
  const at = (px, py) => [(px / 1000 - 0.5) * FW * Z, (0.5 - py / 563) * 2 * Z + UP];
  const size = (px) => (px / 1000) * FW * Z;
  const pic = (name, t, o = {}) => frame("harbinger/" + name, { w: FW * Z, y: UP + bob(t), light: 1 + 0.05 * Math.sin(t * 0.7), ...o });
  // The next state opens from the point where it changes.
  const open = (name, t, k, px, py, o = {}) => { if (k > 0) pic(name, t, k < 1 ? { ring: [px / 1000, py / 563, k * 1.7, 0.08], ...o } : o); };

  function tag(words, px, py, t, alpha = 1, tone = C.text) {
    if (alpha <= 0) return;
    const wide = Math.round(words.length * 24 + 44), w = (0.125 * wide) / 64, [x, y] = at(px, py);
    const name = screen("hb-" + words, wide, 64, words, (g, sw, h) => { box(g, 2, 2, sw - 4, h - 4, 18, C.panel, C.line, 3); font(g, 44, 600); text(g, words, sw / 2, 47, tone, "center"); });
    quad(name, { x: clamp(x, -0.98 + w / 2, 0.96 - w / 2), y: y + bob(t), w, alpha });
  }
  // A straight stroke between two points of the picture.
  function stroke(from, to, thick, t, o) {
    const [a, b] = at(...from), [c, d] = at(...to);
    quad(null, { x: (a + c) / 2, y: (b + d) / 2 + bob(t), w: Math.hypot(c - a, d - b), h: size(thick), rz: Math.atan2(d - b, c - a), ...o });
  }
  // A piece of paper on its way from one point to another.
  function sheet(from, to, k, t, { piece = "slip", wide = 44, lift = 0.16, ...o } = {}) {
    if (k <= 0 || k >= 1) return;
    const [a, b] = at(...from), [c, d] = at(...to);
    quad("harbinger/" + piece, { x: mix(a, c, soft(k)), y: mix(b, d, soft(k)) + Math.sin(k * Math.PI) * lift + bob(t), w: size(wide), rz: Math.sin(k * 7) * 0.4, alpha: ramp(k, 0, 0.15) * (1 - ramp(k, 0.82, 1)), ...o });
  }

  function harbour(p, t) {
    stage(); pic("b", t);
    for (let i = 0; i < 7; i++) sheet([700 + (i % 3) * 35, 40 + i * 34], [600, 300], (t * 0.11 + i / 7) % 1, t, { piece: "clip", wide: 40 });
  }
  function news(p, t) {
    stage();
    const fill = ramp(p, 0.4, 0.6), shake = { rz: 0.006 * Math.sin(t * 13) * (0.5 + 0.5 * Math.sin(t * 1.9)) };
    pic("n1", t, shake);
    open("n2", t, fill, 495, 408, shake);
    for (let i = 0; i < 4; i++) sheet([440 + i * 38, 335], [447 + i * 32, 410], (t * 0.45 + i / 4) % 1, t, { piece: "clip", wide: 30, lift: 0 });
    tag("96,405 documents a day", 500, 45, t, ramp(p, 0.06, 0.16));
    tag("plain rules", 290, 285, t, ramp(p, 0.16, 0.26), C.muted);
    tag("4.7 a day left", 500, 500, t, fill, C.yellow);
  }
  function proof(p, t) {
    stage();
    const pinned = ramp(p, 0.34, 0.46), thrown = ramp(p, 0.72, 0.86), lit = ramp(p, 0.42, 0.5) * (1 - ramp(p, 0.64, 0.7));
    pic("d1", t);
    sheet([466, 262], [610, 165], span(p, 0.16, 0.38), t);
    open("d2", t, pinned, 610, 165);
    if (lit > 0) stroke([436, 252], [512, 284], 20, t, { tint: YELLOW, black: 1, alpha: lit * (0.8 + 0.2 * Math.sin(t * 3)) });
    sheet([466, 262], [545, 308], span(p, 0.69, 0.84), t, { piece: "clip", wide: 60, tint: [1, 0.45, 0.4, 0.8] });
    open("d3", t, thrown, 545, 308);
    tag("source", 300, 300, t, ramp(p, 0.06, 0.16), C.muted);
    tag("claim", 742, 140, t, pinned);
    tag("found in source", 800, 50, t, lit, C.green);
    tag("not in the source", 600, 465, t, thrown, C.red);
  }
  function adding(p, t) {
    const slid = ramp(p, 0.2, 0.38), scale = ramp(p, 0.5, 0.6), copies = ramp(p, 0.68, 0.82);
    if (scale < 1) {
      stage(0.9, 0.05); pic("a1", t);
      for (let i = 0; i < 3; i++) sheet([375 + i * 40, 420], [440, 240], span(p, 0.04 + i * 0.05, 0.28 + i * 0.05), t);
      open("a2", t, slid, 460, 232);
      tag("claims", 400, 462, t, (1 - scale) * ramp(p, 0.04, 0.12));
      tag("arithmetic", 450, 80, t, slid * (1 - scale), C.yellow);
      tag("only watches", 730, 120, t, ramp(p, 0.1, 0.2) * (1 - scale), C.muted);
    }
    if (scale > 0) {
      stage(); pic("e1", t, { alpha: scale });
      open("e2", t, copies, 638, 318);
      tag("first copy: 1", 330, 535, t, scale, C.yellow);
      tag("3 reprints: 0.25 each", 670, 535, t, copies);
    }
  }
  // A clock hand: `hour` is a turn in hours on a 12 hour face.
  function hand(cx, turn, long, thick, t) {
    const a = turn * Math.PI * 2;
    stroke([cx, 171], [cx + Math.sin(a) * long, 171 - Math.cos(a) * long], thick, t, { tint: INK, round: size(thick) / 2 });
  }
  function clocks(p, t) {
    stage();
    const back = span(p, 0.5, 0.8), asked = mix(5, 2, soft(back)), upTo = mix(8, 3, soft(back));
    pic("c0", t);
    hand(432, 1 / 12, 21, 6, t); hand(432, 0, 31, 4, t);
    hand(569, asked / 12, 21, 6, t); hand(569, asked % 1, 31, 4, t);
    for (let i = 0; i < 8; i++) {
      const cx = 351 + 99.5 * (i % 4), cy = i < 4 ? 292 : 394, gone = clamp((i + 0.9 - upTo) / 0.9), [x, y] = at(cx, cy + gone * gone * 110);
      const move = { x, y: y + bob(t), rz: gone * (i % 2 ? 0.9 : -0.9), alpha: 1 - ramp(gone, 0.3, 0.75) };
      quad("harbinger/slip", { ...move, w: size(82) });
      const day = "Aug " + (11 + i), name = screen("hb-" + day, 150, 56, day, (g, w) => { font(g, 40, 700); text(g, day, w / 2, 42, "#3a2412", "center"); });
      quad(name, { ...move, y: move.y - size(12), w: size(70) });
    }
    const now = Math.ceil(upTo - 0.05) - 1;
    stroke([315 + 99.5 * (now % 4), now < 4 ? 340 : 442], [387 + 99.5 * (now % 4), now < 4 ? 340 : 442], 8, t, { tint: YELLOW, alpha: ramp(p, 0.4, 0.5) });
    stroke([432, 92], [432, 132], 3, t, { tint: [0.6, 0.63, 0.7, 1], alpha: ramp(p, 0.06, 0.16) });
    stroke([569, 50], [569, 132], 3, t, { tint: YELLOW, alpha: ramp(p, 0.16, 0.26) });
    tag("when it happened", 420, 72, t, ramp(p, 0.06, 0.16));
    tag("when I learned it", 590, 30, t, ramp(p, 0.16, 0.26), C.yellow);
    tag("learned by Aug " + (11 + now), 500, 515, t, ramp(p, 0.4, 0.5), C.yellow);
  }
  function flag(p, t) {
    stage(0.9);
    const moved = ramp(p, 0.4, 0.56), stop = ramp(p, 0.72, 0.84), fill = ramp(p, 0.76, 0.9);
    pic("g1", t);
    open("g2", t, stop, 750, 150);
    [["supply", 383, 0.62], ["price", 501, 0.35], ["policy", 619, 0.8]].forEach(([label, cx, to], i) => {
      const a = mix(-2.1, -2.1 + to * 4.2, moved) + moved * 0.03 * Math.sin(t * 3 + i);
      stroke([cx, 283], [cx, mix(283, 212, ramp(p, 0.34 + i * 0.03, 0.44 + i * 0.03))], 3, t, { tint: RED, alpha: ramp(p, 0.34, 0.38) });
      stroke([cx, 210], [cx + Math.sin(a) * 31, 210 - Math.cos(a) * 31], 5, t, { tint: RED });
      stroke([cx - 12, 232], [cx + 12, 232], 5, t, { tint: INK, alpha: 1 - moved });
      tag(label, cx, 98, t, ramp(p, 0.06 + i * 0.04, 0.14 + i * 0.04));
    });
    // The tube fills to 4.2 of a mark at 5.
    const level = fill * 101;
    if (level > 1) stroke([275, 425 - level], [275, 425], 28, t, { tint: COFFEE, alpha: 0.9 });
    stroke([255, 305], [297, 305], 4, t, { tint: [0.95, 0.96, 0.98, 1], alpha: ramp(p, 0.7, 0.78) });
    tag("5", 325, 300, t, ramp(p, 0.7, 0.78));
    if (stop > 0.6) {
      const [x, y] = at(776, 108), name = screen("hb-stop", 180, 70, "stop", (g, w) => { font(g, 56, 800); text(g, "STOP", w / 2, 55, "#fff4ea", "center"); });
      quad(name, { x, y: y + bob(t), w: size(78), alpha: ramp(stop, 0.6, 1) });
    }
    tag("needs 5 a day, got 4.2", 500, 535, t, fill, C.red);
  }
  const need = (...n) => n.map((s) => "harbinger/" + s);
  return [
    { need: need("b", "clip"), draw: harbour, x: 0.6 }, { need: need("n1", "n2", "clip"), draw: news, x: 0.6 }, { need: need("d1", "d2", "d3", "slip", "clip"), draw: proof, x: 0.6 },
    { need: need("a1", "a2", "e1", "e2", "slip"), draw: adding, x: 0.6 }, { need: need("c0", "slip"), draw: clocks, x: 0.6 }, { need: need("g1", "g2"), draw: flag, x: 0.6 }];
};
