import { FW, mix, ramp } from "/film.js";
import { C, box, font, tagger, text } from "/ui.js";

const YELLOW = [1, 0.76, 0.28, 1], P = "hyperdrive/";

export default (kit) => {
  const { view, quad, frame, screen, bob } = kit, tag = tagger(kit);
  // Pixel of a 1600x900 picture, as a place in a frame of zoom z.
  const at = (px, py, z, b = 0) => ({ x: (px / 1600 - 0.5) * FW * z, y: (0.5 - py / 900) * 2 * z + b });
  const spot = (px, py, z, b) => { const a = at(px, py, z, b); return [a.x, a.y]; };
  const during = (p, a, b, c = 2, d = 3) => ramp(p, a, b) * (1 - ramp(p, c, d));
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
    const over = 1 - ramp(p, 0.55, 0.9);
    tag("fare: $ ?", spot(660, 610, z, b), 0.28, -0.42, { color: C.yellow, alpha: over });
    tag("graphics card", spot(1180, 300, z, b), 0, 0.26, { alpha: over });
  }
  function slow(p, t) {
    const b = bob(t), z = 0.69, clear = ramp(p, 0, 0.14), alone = ramp(p, 0.46, 0.62), over = 1 - alone, ph = view.asp < 1.15;
    pic("a", z, b); pic("empty", z, b, { alpha: clear }); pic("slow", z, b, { alpha: alone, light: 1 + 0.05 * Math.sin(t * 2) });
    // One crate crosses at a time; the rest queue on the deck at the workshop end.
    const deck = (q, a, w = 0.075) => crate(mix(596, 862, q), mix(421, 352, q), z, b, a, w), queue = 5 * ramp(p, 0.08, 0.42);
    for (let i = 5; i >= 0; i--) { const here = Math.min(1, queue + 1 - i); if (here > 0) deck(0.5 - i * 0.1, here * clear * over, 0.07); }
    const k = (t * 0.22) % 1; deck(mix(0.64, 1, k), clear * over * ramp(k, 0, 0.1) * (1 - ramp(k, 0.9, 1)));
    clock(700, 200, z, b, ramp(p, 0.52, 0.66), 5.7 * ramp(p, 0.58, 0.9));
    tag("processor", spot(380, 330, z, b), ph ? -0.05 : -0.1, 0.27, { alpha: ramp(p, 0, 0.14) });
    tag("graphics card", spot(1100, 262, z, b), 0.12, 0.22, { alpha: during(p, 0, 0.14, 0.46, 0.6) });
    tag("ride data", spot(770, 375, z, b), -0.06, 0.42, { color: C.yellow, alpha: during(p, 0.04, 0.18, 0.22, 0.36) });
    tag("waiting", spot(665, 400, z, b), 0.04, -0.44, { color: C.yellow, alpha: during(p, 0.24, 0.38, 0.46, 0.6) });
    tag("5.7 hours", spot(700, 120, z, b), 0.28, 0.16, { color: C.yellow, alpha: ramp(p, 0.62, 0.76) });
    tag("training: 4.7 hours", spot(700, 280, z, b), ph ? 0.5 : 0.56, -0.06, { alpha: ramp(p, 0.76, 0.9) });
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
    const ph = view.asp < 1.15;
    tag("load", spot(545, 320, z, b), -0.32, 0.34, { alpha: during(p, 0.08, 0.22, 0.46, 0.6) });
    tag("clean", spot(1010, 265, z, b), 0.28, 0.3, { alpha: during(p, 0.18, 0.32, 0.46, 0.6) });
    tag("data stays in memory", spot(735, 385, z, b), 0.32, 0.49, { alpha: ramp(p, 0.76, 0.9) });
    tag("train on 4 cards", spot(790, 690, z, b), ph ? -0.42 : -0.5, -0.27, { alpha: ramp(p, 0.56, 0.7) });
    tag("77 seconds", spot(1270, 730, z, b), -0.14, -0.24, { color: C.yellow, alpha: ramp(p, 0.7, 0.84) });
  }
  function compare(p, t) {
    const b = bob(t), z = 0.86, pick = ramp(p, 0.46, 0.66), dim = 1 - 0.6 * pick, shown = (i) => ramp(p, 0.02 + i * 0.05, 0.16 + i * 0.05);
    pic("mo-a", z, b); pic("mo-b", z, b, { alpha: pick, light: 1 + 0.07 * pick * Math.sin(t * 2.5) });
    const ph = view.asp < 1.15;
    tag("$3.96", spot(490, 420, z, b), 0, 0.12, { alpha: shown(0) * (1 - pick) });
    tag("$3.54", spot(925, mix(270, 195, pick), z, b), 0, 0.17, { color: C.yellow, alpha: shown(3) });
    tag("typical error (RMSE)", spot(700, 650, z, b), ph ? -0.22 : -0.4, -0.3, { color: C.muted, alpha: during(p, 0.08, 0.22, 0.4, 0.54) });
    tag("37 versions", spot(620, 640, z, b), -0.14, -0.32, { alpha: ramp(p, 0.58, 0.72) });
    tag("in production", spot(880, 215, z, b), ph ? -0.48 : -0.5, 0.13, { color: C.yellow, alpha: ramp(p, 0.68, 0.82) });
  }
  function jenkins(p, t) {
    const b = bob(t), z = 1, done = ramp(p, 0.78, 0.92);
    pic("ro-a", z, b);
    // A circle of the lit picture opens where the spark has arrived.
    [[800, 330, 0.18], [915, 370, 0.52], [1060, 420, 0.66]].forEach(([x, y, from]) => { const k = ramp(p, from, from + 0.14); if (k > 0) pic("ro-b", z, b, { ring: [x / 1600, y / 900, 0.24 * k, 0.08], alpha: k }); });
    pic("ro-b", z, b, { alpha: done });
    const in_ = ramp(p, 0.02, 0.16);
    quad(P + "letter", { ...at(mix(462, 531, in_), mix(340, 372, in_), z, b), w: 0.338 * mix(0.6, 1, in_), alpha: ramp(p, 0, 0.14) * (1 - done) });
    [[[560, 372], [765, 375], 0.11], [[765, 375], [895, 415], 0.43], [[895, 415], [1040, 450], 0.6]].forEach(([from, to, start]) => {
      const k = ramp(p, start, start + 0.14); if (k <= 0 || k >= 1) return;
      for (let i = 0; i < 4; i++) { const q = k - i * 0.06; if (q < 0) continue; const a = at(mix(from[0], to[0], q), mix(from[1], to[1], q) - 50 * Math.sin(q * Math.PI), z, b); dot(a.x, a.y, 0.05 - i * 0.01, (1 - i * 0.22) * ramp(k, 0, 0.2) * (1 - ramp(k, 0.8, 1))); }
    });
    const ph = view.asp < 1.15;
    tag("new code", spot(505, 360, z, b), view.asp < 1.15 ? -0.04 : -0.14, 0.36, { color: C.yellow, alpha: during(p, 0.06, 0.2, 0.52, 0.66) });
    tag("train and test", spot(800, 245, z, b), -0.27, 0.28, { alpha: ramp(p, 0.2, 0.34) });
    tag("ship the best", spot(925, 300, z, b), ph ? 0.08 : 0.06, 0.4, { alpha: ramp(p, 0.54, 0.68) });
    tag("test server", spot(1060, 345, z, b), ph ? 0.02 : 0.08, 0.3, { alpha: ramp(p, 0.68, 0.82) });
  }
  function fare(p, t) {
    const b = bob(t), z = 0.82, ask = ramp(p, 0.1, 0.18), lit = ramp(p, 0.6, 0.76), booth = ramp(p, 0.24, 0.4);
    const ph = view.asp < 1.15;
    // Words on the meter screen, dark on its light.
    const guess = screen("hy-guess", 281, 104, "guess", (g) => { font(g, 56, 650); text(g, "$ guess", 140, 72, "#231a05", "center"); });
    pic("fa-a", z, b);
    if (booth > 0) pic("fa-b", z, b, { ring: [880 / 1600, 315 / 900, 0.17, 0.05], alpha: booth });
    pic("fa-b", z, b, { alpha: lit, light: 1 + 0.04 * Math.sin(t * 3) });
    // One plate for each number: from the passenger, over one arc, into the server's window.
    const plate = (k, from, to, word, alpha) => {
      if (alpha < 0.01) return;
      const x = mix(from[0], to[0], k), y = mix(from[1], to[1], k) - 60 * Math.sin(k * Math.PI);
      if (word) tag(word, spot(x, y, z, b), 0, 0, { color: C.yellow, alpha });
      else quad(null, { ...at(x, y, z, b), w: 0.05, h: 0.034, round: 0.008, tint: YELLOW, alpha });
    };
    for (let i = 0; i < 16; i++) {
      const k = (p - 0.12 - i * 0.022) / 0.14; if (k <= 0 || k >= 1) continue;
      plate(k, [1050, 450], [880, 315], i % 4 ? null : ["hour", "riders", "from", "to"][i / 4], ramp(k, 0, 0.1) * (1 - ramp(k, 0.85, 1)));
    }
    const back = ramp(p, 0.53, 0.63); plate(back, [880, 315], [665, 408], "fare", ramp(p, 0.52, 0.55) * (1 - lit));
    tag("16 numbers in", spot(1055, 440, z, b), 0.1, -0.45, { color: C.yellow, alpha: during(p, 0.12, 0.26, 0.46, 0.6) });
    tag("Triton batches requests", spot(880, 185, z, b), ph ? 0.2 : 0.25, 0.23, { alpha: during(p, 0.02, 0.16, 0.52, 0.66) });
    quad(guess, { ...at(665, 408, z, b), w: (0.115 * 281) / 104, h: 0.115, alpha: ramp(p, 0.64, 0.78) });
    tag("one fare out", spot(590, 365, z, b), -0.24, 0.33, { color: C.yellow, alpha: ramp(p, 0.72, 0.86) });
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
