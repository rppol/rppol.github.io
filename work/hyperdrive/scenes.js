import { FW, mix, ramp, soft } from "/film.js";
import { C, box, font, text } from "/ui.js";

const YELLOW = [1, 0.76, 0.28, 1], P = "hyperdrive/";

export default ({ view, quad, frame, screen, bob }) => {
  // Pixel of a 1600x900 picture, as a place in a frame of zoom z.
  const at = (px, py, z, b = 0) => ({ x: (px / 1600 - 0.5) * FW * z, y: (0.5 - py / 900) * 2 * z + b });
  function label(s, px, py, z, b, alpha, tone = C.text, bare = false, h = 0.14) {
    if (alpha < 0.01) return;
    const w = Math.round(s.length * 31 + 64), name = screen("hy-label-" + s, w, 104, s, (g) => {
      if (!bare) box(g, 2, 2, w - 4, 100, 50, "#0d1017e6", "#ffc24780", 3);
      font(g, 56, 650); text(g, s, w / 2, 72, bare ? "#231a05" : tone, "center");
    });
    quad(name, { ...at(px, py, z, b), w: (h * w) / 104, h, alpha });
  }
  const pic = (n, z, b, o) => frame(P + n, { w: FW * z, y: b, ...o });
  const dot = (x, y, d, alpha) => quad(null, { x, y, w: d, h: d, round: d / 2, tint: YELLOW, alpha });
  // A plain yellow crate: a lit top, two sides, dark edges.
  function crate(px, py, z, b, alpha, w = 0.075) {
    const name = screen("hy-crate", 128, 128, "crate", (g) => {
      for (const [fill, pts] of [["#ffd766", [[64, 6], [120, 34], [64, 62], [8, 34]]], ["#b97f0e", [[8, 34], [64, 62], [64, 122], [8, 94]]], ["#eaaa22", [[64, 62], [120, 34], [120, 94], [64, 122]]]]) {
        g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = "#2a1c02"; g.lineWidth = 6; g.lineJoin = "round"; g.stroke();
      }
    });
    quad(name, { ...at(px, py, z, b), w, h: w, alpha });
  }
  // A wall clock; `hours` turns both hands.
  function clock(px, py, z, b, alpha, hours) {
    if (alpha < 0.01) return;
    const step = Math.round(hours * 120), name = screen("hy-clock", 256, 256, step, (g) => {
      g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fillStyle = "#0d1017"; g.fill(); g.strokeStyle = C.yellow; g.lineWidth = 10; g.stroke();
      g.lineCap = "round"; g.strokeStyle = C.text;
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = 6; g.beginPath(); g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); g.lineTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108); g.stroke(); }
      for (const [turns, len, lw] of [[step / 120 / 12, 56, 14], [(step / 120) % 1, 88, 8]]) { const a = turns * 2 * Math.PI; g.lineWidth = lw; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * len, 128 - Math.cos(a) * len); g.stroke(); }
    });
    quad(name, { ...at(px, py, z, b), w: 0.24, h: 0.24, alpha });
  }

  function hero(p, t) {
    const b = bob(t), z = 0.69;
    pic("a", z, b, { light: 1 + 0.06 * Math.sin(t * 0.7) });
    label("fare: $ ?", 680, 730, z, b, 1 - ramp(p, 0.55, 0.9), C.yellow);
  }
  function slow(p, t) {
    const b = bob(t), z = 0.69, clear = ramp(p, 0, 0.06), alone = ramp(p, 0.47, 0.6), over = 1 - alone;
    pic("a", z, b); pic("empty", z, b, { alpha: clear }); pic("slow", z, b, { alpha: alone, light: 1 + 0.05 * Math.sin(t * 2) });
    // One crate crosses at a time; the rest queue on the deck at the workshop end.
    const deck = (q, a, w = 0.075) => crate(mix(596, 862, q), mix(421, 352, q), z, b, a, w), queue = 1 + Math.floor(5 * ramp(p, 0.08, 0.42));
    for (let i = queue - 1; i >= 0; i--) deck(0.5 - i * 0.1, clear * over, 0.07);
    const k = (t * 0.22) % 1; deck(mix(0.64, 1, k), clear * over * ramp(k, 0, 0.1) * (1 - ramp(k, 0.9, 1)));
    clock(700, 200, z, b, ramp(p, 0.52, 0.6), 5.7 * ramp(p, 0.58, 0.9));
    label("processor", 330, 300, z, b, 1);
    label("graphics card", 1150, 170, z, b, over);
    label("ride data", 760, 215, z, b, over, C.yellow);
    label("waiting", 590, 345, z, b, ramp(p, 0.18, 0.26) * over, C.yellow);
    label("5.7 hours", 700, 340, z, b, ramp(p, 0.62, 0.72), C.yellow);
  }
  // Four cards, four lanes: where each lane starts (chute) and ends (furnace).
  const LANES = [[400, 390, 720, 640], [560, 300, 880, 545], [715, 235, 1040, 450], [870, 180, 1190, 380]];
  function inside(p, t) {
    const b = bob(t), z = 0.7, on = ramp(p, 0.06, 0.26), train = ramp(p, 0.5, 0.66);
    pic("fl-a", z, b); pic("fl-b", z, b, { alpha: on }); pic("fl-c", z, b, { alpha: train, light: 1 + 0.08 * train * Math.sin(t * 5) });
    LANES.forEach(([x0, y0, x1, y1], n) => {
      for (let i = 0; i < 2; i++) { const k = (t * 0.16 + i / 2 + n * 0.13) % 1; crate(mix(x0, x1, k), mix(y0, y1, k), z, b, on * ramp(k, 0, 0.1) * (1 - ramp(k, 0.88, 1)), 0.06); }
    });
    clock(1270, 640, z, b, ramp(p, 0.66, 0.74), 77 / 3600 * ramp(p, 0.72, 0.92) * 12);
    label("load", 500, 140, z, b, on);
    label("clean", 1230, 210, z, b, ramp(p, 0.16, 0.34));
    label("train on 4 cards", 520, 790, z, b, train);
    label("77 seconds", 1200, 780, z, b, ramp(p, 0.68, 0.8), C.yellow);
  }
  function compare(p, t) {
    const b = bob(t), z = 0.86, pick = ramp(p, 0.46, 0.66), dim = 1 - 0.6 * pick, shown = (i) => ramp(p, 0.04 + i * 0.05, 0.12 + i * 0.05);
    pic("mo-a", z, b); pic("mo-b", z, b, { alpha: pick, light: 1 + 0.07 * pick * Math.sin(t * 2.5) });
    [["$3.96", 490, 370], ["$3.67", 650, 325], ["$3.60", 800, 285], null, ["$3.56", 1085, 265]].forEach((v, i) => v && label(v[0], v[1], v[2], z, b, shown(i) * dim));
    label("$3.54", 935, mix(215, 120, pick), z, b, shown(3), pick > 0.5 ? C.yellow : C.text);
    label("typical error (RMSE)", 700, 745, z, b, ramp(p, 0.1, 0.2) * (1 - pick), C.muted);
    label("production", 690, 745, z, b, pick, C.yellow);
  }
  function jenkins(p, t) {
    const b = bob(t), z = 1, done = ramp(p, 0.78, 0.9);
    pic("ro-a", z, b);
    // A circle of the lit picture opens where the spark has arrived.
    [[800, 330, 0.18], [915, 370, 0.52], [1060, 420, 0.66]].forEach(([x, y, from]) => { const k = ramp(p, from, from + 0.1); if (k > 0) pic("ro-b", z, b, { ring: [x / 1600, y / 900, 0.24 * k, 0.08], alpha: k }); });
    pic("ro-b", z, b, { alpha: done });
    const in_ = ramp(p, 0.02, 0.11);
    quad(P + "letter", { ...at(mix(462, 531, in_), mix(340, 372, in_), z, b), w: 0.338 * mix(0.6, 1, in_), alpha: ramp(p, 0.02, 0.05) * (1 - done) });
    [[[560, 372], [765, 375], 0.11], [[765, 375], [895, 415], 0.43], [[895, 415], [1040, 450], 0.6]].forEach(([from, to, start]) => {
      const k = ramp(p, start, start + 0.08); if (k <= 0 || k >= 1) return;
      for (let i = 0; i < 4; i++) { const q = k - i * 0.06; if (q < 0) continue; const a = at(mix(from[0], to[0], q), mix(from[1], to[1], q) - 50 * Math.sin(q * Math.PI), z, b); dot(a.x, a.y, 0.05 - i * 0.01, 1 - i * 0.22); }
    });
    label("new code", 520, 270, z, b, ramp(p, 0.08, 0.16), C.yellow);
    label("train", 760, 145, z, b, ramp(p, 0.2, 0.28));
    label("pick best", 975, 150, z, b, ramp(p, 0.54, 0.62));
    label("test server", 1105, 232, z, b, ramp(p, 0.68, 0.76));
  }
  function fare(p, t) {
    const b = bob(t), z = 0.82, ask = ramp(p, 0.1, 0.18), lit = ramp(p, 0.62, 0.7), booth = ramp(p, 0.24, 0.4);
    pic("fa-a", z, b);
    if (booth > 0) pic("fa-b", z, b, { ring: [880 / 1600, 315 / 900, 0.17, 0.05], alpha: booth });
    pic("fa-b", z, b, { alpha: lit, light: 1 + 0.04 * Math.sin(t * 3) });
    // One plate for each number: from the passenger, over one arc, into the server's window.
    const plate = (k, from, to, word, alpha) => {
      if (alpha < 0.01) return;
      const x = mix(from[0], to[0], k), y = mix(from[1], to[1], k) - 60 * Math.sin(k * Math.PI);
      if (word) label(word, x, y, z, b, alpha, C.yellow, false, 0.12);
      else quad(null, { ...at(x, y, z, b), w: 0.05, h: 0.034, round: 0.008, tint: YELLOW, alpha });
    };
    for (let i = 0; i < 16; i++) {
      const k = (p - 0.12 - i * 0.022) / 0.14; if (k <= 0 || k >= 1) continue;
      plate(k, [1050, 450], [880, 315], i % 4 ? null : ["hour", "riders", "from", "to"][i / 4], ramp(k, 0, 0.1) * (1 - ramp(k, 0.85, 1)));
    }
    const back = ramp(p, 0.53, 0.63); plate(back, [880, 315], [665, 408], "fare", ramp(p, 0.52, 0.55) * (1 - lit));
    label("16 numbers", 1160, 290, z, b, ramp(p, 0.12, 0.2) * (1 - ramp(p, 0.5, 0.56)), C.yellow);
    label("server", 850, 140, z, b, soft(ramp(p, 0.02, 0.14)));
    label("$ guess", 665, 408, z, b, ramp(p, 0.68, 0.74), C.text, true, 0.115);
    gap(800, 840, z, b, ramp(p, 0.74, 0.86));
  }
  // How far apart the guess and the real fare are on average; the bar lengths carry no values.
  function gap(px, py, z, b, alpha) {
    if (alpha < 0.01) return;
    const name = screen("hy-gap", 900, 300, "gap", (g) => {
      box(g, 2, 2, 896, 296, 36, "#0d1017e6", "#ffc24780", 3);
      font(g, 58, 650);
      [["real fare", 500, C.text, 84], ["guess", 400, C.yellow, 176]].forEach(([s, w, tone, y]) => { text(g, s, 300, y + 20, tone, "right"); box(g, 330, y - 22, w, 44, 12, tone); });
      g.strokeStyle = C.muted; g.lineWidth = 4; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(730, 60); g.lineTo(730, 220); g.moveTo(830, 60); g.lineTo(830, 220); g.stroke(); g.setLineDash([]);
      text(g, "$1.68 apart, on average", 450, 268, C.text, "center");
    });
    quad(name, { ...at(px, py, z, b), w: 1.02, h: 0.34, alpha });
  }
  return [
    { need: ["a"], draw: hero, x: 0.6, join: true }, { need: ["a", "empty", "slow"], draw: slow, x: 0.6 }, { need: ["fl-a", "fl-b", "fl-c"], draw: inside, x: 0.6 },
    { need: ["mo-a", "mo-b"], draw: compare, x: 0.6 }, { need: ["ro-a", "ro-b", "letter"], draw: jenkins, x: 0.6 }, { need: ["fa-a", "fa-b"], draw: fare, x: 0.6 },
  ].map((s) => ({ ...s, need: s.need.map((n) => P + n) }));
};
