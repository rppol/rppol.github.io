import { FW, mix, out, ramp, soft, span } from "/film.js";
import { C, box, font, tagger, text } from "/ui.js";

const CORAL = [0.93, 0.5, 0.4, 1], CARD = [0.97, 0.96, 0.94, 1], RAIN = [0.75, 0.86, 1, 1], WARM = [1, 0.85, 0.55, 1];
const TRAY = [0.229, 0.32, 0.41, 0.5025, 0.596, 0.6875, 0.7775], SCORE = [1, 0.17, 0.07, 0.05, 0.09, 0.12, 0.14];

export default (kit) => {
  const { quad, frame, screen, bob } = kit, tag = tagger(kit);
  const during = (p, a, b = 9) => ramp(p, a, a + 0.1) * (1 - ramp(p, b - 0.1, b));
  const pin = (words, from, dx, dy, alpha, color = "#e8785f") => tag(words, from, dx, dy, { color, alpha });
  // A point of a picture (u, v from its top left) in world units, for a frame of zoom z.
  const at = (u, v, z, b = 0) => [(u - 0.5) * FW * z, (0.5 - v) * 2 * z + b];
  const view = (name, z, b, alpha = 1, ring) => { if (alpha > 0.003) frame("albert/" + name, { w: FW * z, y: b, alpha, ring }); };
  const dot = (x, y, w, h, tint, alpha = 1, rz = 0) => quad(null, { x, y, w, h, rz, round: Math.min(w, h) / 2, tint, alpha });
  // Something said: a white porcelain slip with coral edge and dark words. It never leaves the part of the screen beside the text.
  const slip = (words, x, y, alpha = 1, h = 0.14) => {
    if (alpha < 0.01) return;
    const px = Math.round(words.length * 25 + 70), w = (h * px) / 90;
    quad(screen("albert-" + words, px, 90, words, (g) => { box(g, 3, 3, px - 6, 84, 24, "#f7f4ef", "#e8785f", 6); font(g, 50, 650); text(g, words, px / 2, 62, "#23201e", "center"); }),
      { x: Math.min(0.96 - w / 2, Math.max(-0.97 + w / 2, x)), y, w, h, alpha });
  };
  // Light on black, so that it only adds.
  const beam = () => screen("albert-beam", 64, 256, 1, (g) => {
    const a = g.createLinearGradient(0, 0, 64, 0); a.addColorStop(0, "#000"); a.addColorStop(0.5, "#ff9a78"); a.addColorStop(1, "#000"); g.fillStyle = a; g.fillRect(0, 0, 64, 256);
    const b = g.createLinearGradient(0, 0, 0, 256); b.addColorStop(0, "#000"); b.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = b; g.fillRect(0, 0, 64, 256);
  });
  const chalk = (words, y, alpha) => {
    if (alpha < 0.01) return;
    quad(screen("albert-chalk-" + words, 400, 120, words, (g) => { font(g, 90, 650); text(g, words, 200, 92, "#f7f4ef", "center"); }), { y, w: 0.6, h: 0.18, alpha });
  };

  // One person speaks, and one door of seven is lit.
  function hero(p, t) {
    const z = 0.78, b = bob(t) + 0.06;
    view("counter", z, b);
    const [x, y] = at(0.505, 0.4, z, b); quad(beam(), { x, y: y - 0.02, w: 0.22, h: 0.34, black: 1, alpha: 0.2 + 0.2 * ramp(p, 0, 0.4) + 0.07 * Math.sin(t * 2) });
    slip("will it rain?", at(0.36, 0, z)[0], 0.64 + b, ramp(p, 0.1, 0.25));
    pin("alBERT", at(0.6, 0.34, z, b), 0.36, 0.16, 1);
    pin("seven intents", at(0.51, 0.3, z, b), 0.14, 0.36, during(p, 0.16));
  }

  // Three people, three sentences, one umbrella.
  const WAYS = [["will it rain?", -0.68, 0.34], ["get the weather", 0, 0.68], ["is it hot?", 0.68, 0.34]];
  function words(p, t) {
    const z = 0.76, b = bob(t), melt = ramp(p, 0.54, 0.7), one = ramp(p, 0.62, 0.78);
    view("three", z, b); view("three2", z, b, ramp(p, 0.54, 0.7));
    const [ux, uy] = at(0.418, 0.4, z, b);
    WAYS.forEach(([words, x, y], i) => {
      const k = out(span(p, 0.05 + i * 0.1, 0.17 + i * 0.1));
      slip(words, mix(x, ux, melt), mix(mix(y + 0.3, y, k) + b + Math.sin(t * 1.3 + i * 2) * 0.012, uy, melt), ramp(k, 0, 0.6) * (1 - ramp(melt, 0.6, 1)), 0.14 * (1 - 0.6 * melt));
    });
    pin("one wish: weather", [ux, uy + 0.08], -0.32, 0.35, one);
    pin("reads it all", at(0.5, 0.28, z, b), 0.48, 0.3, during(p, 0.7));
  }

  // Seven trays, seven scores. The highest one wins, and the city is picked out.
  function trays(p, t) {
    const z = 0.78, b = bob(t), fly = ramp(p, 0.06, 0.24), score = ramp(p, 0.26, 0.44), pick = ramp(p, 0.56, 0.72);
    view("trays", z, b);
    const [tx, ty] = at(TRAY[0], 0.535, z, b);
    TRAY.forEach((u, i) => {
      const [x, y] = at(u, 0.535, z, b), h = SCORE[i] * 0.62 * score;
      if (h > 0.005) quad(beam(), { x, y: y + h / 2, w: 0.22, h, black: 1, alpha: i ? 0.65 : 1 });
      if (h > 0.005 && !i) quad(beam(), { x, y: y + h / 2, w: 0.14, h, black: 1 });
    });
    slip("will it rain in Pune?", 0, mix(0.86, 0.74, fly) + b, ramp(p, 0, 0.14), 0.15);
    const go = span(p, 0.12, 0.32);
    if (go > 0) dot(mix(0, tx, soft(go)), mix(0.66, ty, go * go), 0.16, 0.09, CARD, 1 - ramp(p, 0.3, 0.38), Math.sin(go * 3) * 0.3);
    dot(tx, ty + 0.01, 0.14, 0.07, CARD, ramp(p, 0.3, 0.38));
    pin("seven trays", at(0.5, 0.56, z, b), 0, -0.4, during(p, 0.04, 0.4), C.muted);
    pin("seven scores", at(TRAY[5], 0.5, z, b), 0.06, 0.45, during(p, 0.28, 0.54), C.muted);
    pin("highest score wins", [tx + 0.06, 0.26 + b], 0.42, 0.08, during(p, 0.36, 0.56));
    pin("GetWeather", [tx, ty - 0.06], 0.16, -0.36, during(p, 0.4));
    pin("spaCy: city Pune", [0.3, 0.68 + b], 0.08, -0.32, during(p, 0.56));
  }

  // Three shop windows have something in them. Four only have a signpost.
  const UP = [[0.34, "live weather"], [0.5, "a song link"], [0.667, "a definition"]], LOW = [0.321, 0.441, 0.562, 0.688];
  function wishes(p, t) {
    const z = 0.86, b = bob(t);
    view("street", z, b);
    UP.forEach(([u, words], i) => {
      const on = ramp(p, 0.04 + i * 0.1, 0.18 + i * 0.1), [x, y] = at(u, 0.33, z, b);
      view("street2", z, b, Math.min(1, on * 4), [u, 0.4, 0.145 * on, 0.02]);
      pin(words, [x, y], x * 0.12, i === 1 ? 0.47 : 0.36, during(p, 0.08 + i * 0.1, 0.56));
    });
    LOW.forEach((u, i) => { const on = ramp(p, 0.5 + i * 0.04, 0.64 + i * 0.04); view("street2", z, b, Math.min(1, on * 4), [u, 0.698, 0.105 * on, 0.015]); });
    for (let i = 0; i < 9; i++) {
      const [x, y] = at(0.3 + i * 0.01, 0.37, z, b), k = (t * 1.1 + i * 0.41) % 1;
      dot(x, y - k * 0.13, 0.008, 0.045, RAIN, ramp(p, 0.14, 0.2) * (1 - k) * 0.9);
    }
    for (let i = 0; i < 7; i++) {
      const [x, y] = at(0.667, 0.43, z, b), k = (t * 0.35 + i / 7) % 1;
      dot(x + Math.sin(i * 2.4) * 0.13 * k, y + k * 0.16, 0.022, 0.022, WARM, ramp(p, 0.34, 0.4) * Math.sin(k * Math.PI));
    }
    pin("same link every time", at(0.5, 0.76, z, b), 0, -0.25, during(p, 0.64));
  }

  // Two passes through the stack at school, then the empty shelf.
  const FLOOR = -0.44, TALL = 0.465;
  function lessons(p, t) {
    const z = 0.74, b = bob(t), r1 = span(p, 0.06, 0.3), r2 = span(p, 0.37, 0.6), mine = ramp(p, 0.62, 0.76);
    if (mine < 1) {
      view("class", z, b);
      const gone = soft(r1) - soft(r2), left = at(0.25, 0, z)[0], right = -left;
      for (const [x, k] of [[left, 1 - gone], [right, gone]]) if (k > 0.04) quad("albert/stack", { x, y: FLOOR + TALL / 2 + b, w: 0.36, h: TALL, push: k - 1 });
      let seen = 0;
      for (const [r, from, to] of [[r1, left, right], [r2, right, left]]) if (r > 0 && r < 1) for (let i = 0; i < 7; i++) {
        const k = span(r, i * 0.12, i * 0.12 + 0.28); if (k <= 0 || k >= 1) continue;
        const x = mix(from, to, soft(k)), y = mix(FLOOR + TALL * 0.8, -0.04, Math.sin(k * Math.PI)) + b;
        dot(x, y, 0.15, 0.095, CORAL); dot(x, y, 0.135, 0.08, CARD);
        if (Math.abs(x) < 0.4) seen = x;
      }
      // The eyes follow the card that passes.
      for (const u of [0.4875, 0.5175]) { const [x, y] = at(u, 0.453, z, b); dot(x + seen * 0.045, y, 0.028, 0.028, WARM, (r1 > 0 && r1 < 1) || (r2 > 0 && r2 < 1) ? 0.9 : 0); }
      const board = at(0.5, 0.31, z, b)[1];
      chalk("round 1", board, ramp(p, 0.04, 0.08) * (1 - ramp(p, 0.28, 0.3)));
      chalk("99.3%", board, ramp(p, 0.3, 0.33) * (1 - ramp(p, 0.55, 0.58)));
      chalk("99.5%", board, ramp(p, 0.58, 0.61));
      pin("13,872 sentences", [left, FLOOR + TALL + b], 0.13, 0.5, during(p, 0, 0.36));
      pin("starts from BERT-Base", at(0.55, 0.53, z, b), 0.3, -0.56, during(p, 0.06, 0.36));
      pin("a tenth checks it", [left, FLOOR + 0.08 + b], 0.2, -0.3, during(p, 0.18, 0.36), C.muted);
      pin("validation accuracy", at(0.62, 0.22, z, b), 0.14, 0.27, during(p, 0.36, 0.66), C.green);
    }
    if (mine > 0) {
      const s = 0.69, full = ramp(p, 0.8, 0.94);
      view("shelf2", s, b, mine); view("shelf3", s, b, full);
      const [hx, hy] = at(0.765, 0.555, s, b), [cx, cy] = at(0.79, 0.53, s, b);
      for (let i = 0; i < 5; i++) {
        const k = span(p, 0.74 + i * 0.015, 0.8 + i * 0.015); if (k <= 0 || k >= 1) continue;
        const x = mix(hx, cx, soft(k)), y = mix(hy, cy, k) + Math.sin(k * Math.PI) * 0.18;
        dot(x, y, 0.12, 0.06, CORAL); dot(x, y, 0.105, 0.046, CARD);
      }
      pin("no such sentences", [cx, cy + 0.1], -0.23, 0.4, during(p, 0.66, 0.84), C.muted);
      pin("2,006 I wrote", [cx, cy + 0.1], -0.23, 0.4, during(p, 0.84));
    }
  }

  // Trained in the kiln, stored on the shelf, copied to the server. Then a sentence goes there and back.
  const H = 0.9;
  function house(p, t) {
    const b = bob(t), store = span(p, 0.05, 0.18), load = span(p, 0.2, 0.36), on = ramp(p, 0.3, 0.46), go = ramp(p, 0.52, 0.66);
    view("house0", H, b); view("house", H, b, on);
    const [kx, ky] = at(0.37, 0.29, H, b), [sx, sy] = at(0.644, 0.224, H, b), [rx, ry] = at(0.66, 0.57, H, b);
    quad("albert/kiln", { x: kx, y: ky + 0.1, w: 0.23, light: 1 + 0.15 * Math.sin(t * 3) });
    const parcel = (x, y) => quad("albert/box", { x, y, w: 0.11 });
    if (store > 0 && store < 1) parcel(mix(kx, sx, soft(store)), mix(ky + 0.08, sy, store) + Math.sin(store * Math.PI) * 0.2);
    if (load > 0 && load < 1) parcel(mix(sx, rx, soft(load)), mix(sy, ry, soft(load)) + Math.sin(load * Math.PI) * 0.12);
    pin("SageMaker trains", [kx, ky + 0.16 + b * 0.5], -0.14, 0.2, during(p, 0.02, 0.48));
    pin("S3: the model", [sx, sy + 0.06], 0.14, 0.18, during(p, 0.14, 0.48));
    pin("one EC2 server", at(0.69, 0.5, H, b), -0.03, 0.34, during(p, 0.32, 0.56));
    pin("website", at(0.37, 0.65, H, b), -0.14, -0.42, during(p, 0.46));
    pin("API server", at(0.64, 0.65, H, b), 0.1, -0.42, during(p, 0.48));
    pin("no live version today", at(0.5, 0.32, H, b), 0, 0.42, during(p, 0.74), C.muted);
    // Person, website room, API desk, then the same way back.
    if (go) {
      const path = [[0.258, 0.635], [0.345, 0.55], [0.575, 0.635]], q = (t * 0.25) % 1, back = q > 0.5, k = (back ? 1 - q : q) * 4, i = Math.min(1, k | 0), f = soft(k - i);
      const [x, y] = at(mix(path[i][0], path[i + 1][0], f), mix(path[i][1], path[i + 1][1], f), H, b);
      // The words change while the slip is faded out at each end of the way.
      const turn = Math.min(1, Math.min(q, 1 - q, Math.abs(q - 0.5)) * 14);
      slip(back ? "the answer" : "will it rain?", x, y + 0.14 + Math.sin(f * Math.PI) * 0.1, go * turn, 0.12);
    }
  }

  const A = (...n) => n.map((x) => "albert/" + x);
  return [
    { need: A("counter"), draw: hero, x: 0.6 }, { need: A("three", "three2"), draw: words, x: 0.6 }, { need: A("trays"), draw: trays, x: 0.6 },
    { need: A("street", "street2"), draw: wishes, x: 0.6 }, { need: A("class", "stack", "shelf2", "shelf3"), draw: lessons, x: 0.6 }, { need: A("house0", "house", "kiln", "box"), draw: house, x: 0.6 }];
};
