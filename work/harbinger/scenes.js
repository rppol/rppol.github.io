import { FW, clamp, mix, ramp, soft, span } from "/film.js";
import { C, font, tagger, text } from "/ui.js";

const RED = [0.85, 0.22, 0.18, 1], YELLOW = [0.95, 0.72, 0.18, 1], INK = [0.16, 0.1, 0.05, 1], COFFEE = [0.55, 0.31, 0.12, 1];

export default (kit) => {
  const { view, quad, frame, screen, bob } = kit, tag = tagger(kit);
  // The picture of the scene being drawn: its zoom and how far it is raised.
  let Z = 0.95, UP = 0;
  const stage = (z = 0.95, up = 0) => { Z = z; UP = up; };
  // A point of a picture, measured on a 1000 x 563 copy of it, in world units.
  const at = (px, py) => [(px / 1000 - 0.5) * FW * Z, (0.5 - py / 563) * 2 * Z + UP];
  const size = (px) => (px / 1000) * FW * Z;
  const pic = (name, t, o = {}) => frame("harbinger/" + name, { w: FW * Z, y: UP + bob(t), light: 1 + 0.05 * Math.sin(t * 0.7), ...o });
  // The next state opens from the point where it changes.
  const open = (name, t, k, px, py, o = {}) => { if (k > 0) pic(name, t, k < 1 ? { ring: [px / 1000, py / 563, k * 1.7, 0.08], alpha: ramp(k, 0, 0.25), ...o } : o); };

  const spot = (px, py, t) => { const [x, y] = at(px, py); return [x, y + bob(t)]; };
  const during = (p, a, b, c = 2, d = 3) => ramp(p, a, b) * (1 - ramp(p, c, d));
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
    tag("coffee news", spot(664, 130, t), 0.06, 0.24, { alpha: ramp(p, 0.04, 0.2) });
    tag("reads and quotes", spot(520, 215, t), -0.54, 0.28, { color: C.yellow, alpha: ramp(p, 0.14, 0.3) });
    tag("pinned claims", spot(595, 180, t), 0.22, 0.2, { color: C.blue, alpha: ramp(p, 0.24, 0.4) });
  }
  function news(p, t) {
    stage();
    const fill = ramp(p, 0.4, 0.6), shake = { rz: 0.006 * Math.sin(t * 13) * (0.5 + 0.5 * Math.sin(t * 1.9)) };
    pic("n1", t, shake);
    open("n2", t, fill, 495, 408, shake);
    for (let i = 0; i < 4; i++) sheet([440 + i * 38, 335], [447 + i * 32, 410], (t * 0.45 + i / 4) % 1, t, { piece: "clip", wide: 30, lift: 0 });
    const ph = view.asp < 1.15;
    tag("96,405 documents a day", spot(511, 105, t), ph ? 0.35 : 0.44, 0.17, { alpha: during(p, 0.04, 0.2, 0.34, 0.48) });
    tag("plain rules", spot(400, 290, t), ph ? -0.28 : -0.38, -0.11, { color: C.muted, alpha: ramp(p, 0.34, 0.5) });
    tag("4.7 a day left", spot(492, 405, t), 0.37, -0.3, { color: C.yellow, alpha: ramp(p, 0.52, 0.68) });
  }
  function proof(p, t) {
    stage();
    const pinned = ramp(p, 0.32, 0.48), thrown = ramp(p, 0.72, 0.86), lit = during(p, 0.4, 0.54, 0.6, 0.74);
    pic("d1", t);
    sheet([466, 262], [610, 165], span(p, 0.16, 0.38), t);
    open("d2", t, pinned, 610, 165);
    if (lit > 0) stroke([436, 252], [512, 284], 20, t, { tint: YELLOW, black: 1, alpha: lit * (0.8 + 0.2 * Math.sin(t * 3)) });
    sheet([466, 262], [545, 308], span(p, 0.69, 0.84), t, { piece: "clip", wide: 60, tint: [1, 0.45, 0.4, 0.8] });
    open("d3", t, thrown, 545, 308);
    tag("the model reads", spot(411, 130, t), -0.27, 0.18, { color: C.yellow, alpha: during(p, 0.04, 0.18, 0.24, 0.38) });
    tag("source", spot(415, 268, t), -0.46, -0.06, { color: C.muted, alpha: during(p, 0.08, 0.22, 0.62, 0.76) });
    tag("claim", spot(608, 170, t), 0.2, 0.38, { alpha: ramp(p, 0.36, 0.52) });
    tag("found in source", spot(470, 272, t), -0.42, -0.65, { color: C.green, alpha: lit });
    tag("not in the source", spot(540, 325, t), 0.36, -0.48, { color: C.red, alpha: ramp(p, 0.76, 0.9) });
  }
  function adding(p, t) {
    const slid = ramp(p, 0.2, 0.38), scale = ramp(p, 0.46, 0.62), copies = ramp(p, 0.68, 0.84), ph = view.asp < 1.15;
    if (scale < 1) {
      stage(0.9, 0.05); pic("a1", t);
      for (let i = 0; i < 3; i++) sheet([375 + i * 40, 420], [440, 240], span(p, 0.04 + i * 0.05, 0.28 + i * 0.05), t);
      open("a2", t, slid, 460, 232);
      tag("claims", spot(425, 420, t), -0.36, -0.27, { alpha: during(p, 0.02, 0.16, 0.38, 0.52) });
      tag("code does the sum", spot(461, 85, t), -0.3, 0.09, { color: C.yellow, alpha: during(p, 0.22, 0.38, 0.38, 0.52) });
      tag("model only watches", spot(675, 172, t), ph ? -0.1 : -0.06, 0.34, { color: C.muted, alpha: during(p, 0.08, 0.24, 0.38, 0.52) });
    }
    if (scale > 0) {
      stage(); pic("e1", t, { alpha: scale });
      open("e2", t, copies, 638, 318);
      tag("first copy: full", spot(358, 385, t), -0.07, -0.37, { color: C.yellow, alpha: ramp(p, 0.56, 0.72) });
      tag("reprint: a quarter", spot(640, 322, t), ph ? -0.03 : 0.06, -0.38, { alpha: ramp(p, 0.72, 0.88) });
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
      const cx = 351 + 99.5 * (i % 4), cy = i < 4 ? 292 : 394, gone = soft(clamp((i + 0.9 - upTo) / 0.9)), [x, y] = at(cx, cy + gone * gone * 110);
      const move = { x, y: y + bob(t), rz: gone * (i % 2 ? 0.9 : -0.9), alpha: 1 - ramp(gone, 0.3, 0.75) };
      quad("harbinger/slip", { ...move, w: size(82) });
      const day = "Aug " + (11 + i), name = screen("hb-" + day, 150, 56, day, (g, w) => { font(g, 40, 700); text(g, day, w / 2, 42, "#3a2412", "center"); });
      quad(name, { ...move, y: move.y - size(12), w: size(70) });
    }
    // The mark under the newest slip left fades from one slip to the next.
    for (let i = 0; i < 8; i++) {
      const y = i < 4 ? 340 : 442, near = clamp(1 - Math.abs(upTo - 1 - i));
      if (near) stroke([315 + 99.5 * (i % 4), y], [387 + 99.5 * (i % 4), y], 8, t, { tint: YELLOW, alpha: near * ramp(p, 0.38, 0.52) });
    }
    tag("when it happened", spot(432, 122, t), -0.27, 0.23, { alpha: during(p, 0.04, 0.2, 0.52, 0.66) });
    tag("when I learned it", spot(569, 122, t), 0.27, 0.23, { color: C.yellow, alpha: during(p, 0.16, 0.32, 0.52, 0.66) });
    tag("ask about a date", spot(420, 394, t), -0.28, -0.35, { color: C.blue, alpha: ramp(p, 0.42, 0.56) });
    tag("later news hidden", spot(610, 420, t), 0.13, -0.27, { color: C.yellow, alpha: ramp(p, 0.62, 0.78) });
  }
  function flag(p, t) {
    stage(0.9);
    const moved = ramp(p, 0.4, 0.56), stop = ramp(p, 0.72, 0.86), fill = ramp(p, 0.76, 0.9);
    pic("g1", t);
    open("g2", t, stop, 750, 150);
    [[383, 0.62, "supply risk", -0.17, 0.24], [501, 0.35, "price pressure", 0, 0.4], [619, 0.8, "policy shock", 0.12, 0.24]].forEach(([cx, to, words, dx, dy], i) => {
      const a = mix(-2.1, -2.1 + to * 4.2, moved) + moved * 0.03 * Math.sin(t * 3 + i);
      stroke([cx, 283], [cx, mix(283, 212, ramp(p, 0.34 + i * 0.03, 0.44 + i * 0.03))], 3, t, { tint: RED, alpha: ramp(p, 0.34, 0.48) });
      stroke([cx, 210], [cx + Math.sin(a) * 31, 210 - Math.cos(a) * 31], 5, t, { tint: RED });
      stroke([cx - 12, 232], [cx + 12, 232], 5, t, { tint: INK, alpha: 1 - moved });
      tag(words, spot(cx, 162, t), dx, dy, { alpha: during(p, 0.28 + i * 0.04, 0.42 + i * 0.04, 0.48, 0.62) });
    });
    // The tube fills to 4.2 of a mark at 5.
    const level = fill * 101;
    if (level > 1) stroke([275, 425 - level], [275, 425], 28, t, { tint: COFFEE, alpha: 0.9 });
    stroke([255, 305], [297, 305], 4, t, { tint: [0.95, 0.96, 0.98, 1], alpha: ramp(p, 0.66, 0.8) });
    if (stop > 0.4) {
      const [x, y] = at(776, 108), name = screen("hb-stop", 180, 70, "stop", (g, w) => { font(g, 56, 800); text(g, "STOP", w / 2, 55, "#fff4ea", "center"); });
      quad(name, { x, y: y + bob(t), w: size(78), alpha: ramp(stop, 0.4, 1) });
    }
    const ph = view.asp < 1.15;
    tag("no claims, no number", spot(501, 165, t), 0, 0.4, { alpha: during(p, 0.02, 0.16, 0.22, 0.36) });
    tag("sentences under each", spot(501, 320, t), 0.02, -0.5, { color: C.blue, alpha: during(p, 0.5, 0.64, 0.64, 0.76) });
    tag("bar: 5 a day", spot(265, 303, t), ph ? 0.2 : -0.08, ph ? 0.76 : 0.28, { alpha: ramp(p, 0.7, 0.84) });
    tag("measured: 4.2", spot(268, 345, t), ph ? 0.17 : -0.06, -0.52, { color: C.red, alpha: ramp(p, 0.78, 0.92) });
  }
  const need = (...n) => n.map((s) => "harbinger/" + s);
  return [
    { need: need("b", "clip"), draw: harbour, x: 0.6 }, { need: need("n1", "n2", "clip"), draw: news, x: 0.6 }, { need: need("d1", "d2", "d3", "slip", "clip"), draw: proof, x: 0.6 },
    { need: need("a1", "a2", "e1", "e2", "slip"), draw: adding, x: 0.6 }, { need: need("c0", "slip"), draw: clocks, x: 0.6 }, { need: need("g1", "g2"), draw: flag, x: 0.6 }];
};
