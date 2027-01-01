import { FW, mix, out, ramp, soft, span } from "/film.js";
import { C, box, font, text } from "/ui.js";

const GREEN = [0.5, 0.92, 0.7, 1], RED = [1, 0.47, 0.4, 1], FIRE = [1, 0.76, 0.28, 1], DIM = [0.25, 0.28, 0.3, 1];

export default ({ quad, frame, screen, bob }) => {
  // A point of a picture (u, v from its top left) in world units, for a frame of zoom z.
  const at = (u, v, z, b = 0) => [(u - 0.5) * FW * z, (0.5 - v) * 2 * z + b];
  const room = (name, z, b, alpha = 1, light = 1) => frame("mention/" + name, { w: FW * z, y: b, alpha, light });
  const cross = (from, to, k, z, b) => { if (k < 1) room(from, z, b); if (k > 0) room(to, z, b, k); };
  const dot = (x, y, d, tint, alpha = 1) => quad(null, { x, y, w: d, h: d, round: d / 2, tint, alpha });
  const label = (words, x, y, color = C.text, alpha = 1) => {
    if (alpha < 0.01) return;
    const w = words.length * 27 + 60, h = 0.15;
    quad(screen("mention-" + color + words, w, 90, words, (g) => { box(g, 2, 2, w - 4, 86, 43, "rgba(13,16,23,0.9)", color, 3); font(g, 50, 650); text(g, words, w / 2, 62, color, "center"); }), { x, y, w: (h * w) / 90, h, alpha });
  };
  const letter = (x, y, w, o = {}) => quad("mention/letter", { x, y, w, light: 1.05, ...o });

  // A letter that carries the event's number, so a copy of it can be told apart.
  const numbered = (x, y, w, o = {}) => {
    letter(x, y, w, o);
    quad(screen("mention-no7", 200, 90, "no7", (g) => { font(g, 66, 700); text(g, "no. 7", 100, 68, "#14251c", "center"); }), { x, y: y - w * 0.13, w: 0.24, h: 0.108, rz: o.rz ?? 0, alpha: o.alpha ?? 1 });
  };
  const glow = (x, y, tint, alpha, w = 0.9) => quad(null, { x, y, w, h: w * 0.56, tint, alpha, ring: [0.5, 0.5, 0.02, 0.45] });
  const OFFICE = 0.95;

  function night(p, t) {
    const b = bob(t);
    room("night", OFFICE, b, 1, 1 + 0.06 * Math.sin(t * 0.8));
    const [sx, sy] = at(0.669, 0.527, OFFICE, b);
    label("asleep", sx, sy + 0.24, C.muted, 0.9); label("awake", 0.42, -0.5, C.green);
  }

  // Someone asks. First the slow way, where the question comes back and is answered twice. Then the good way.
  function ack(p, t) {
    const z = OFFICE, b = bob(t);
    cross("night", "awake", ramp(p, 0, 0.05), z, b);
    const [sx, sy] = at(0.5, 0.41, z, b), [dx, dy] = at(0.54, 0.687, z, b), [px, py] = at(0.485, 0.47, z, b), [hx, hy] = at(0.53, 0.5, z, b);
    const DESK = -0.85;
    const fly = (k, ox = 0, oy = 0, o = {}) => letter(mix(sx, dx + ox, k), mix(sy, dy + oy, k) + Math.sin(k * Math.PI) * 0.2, mix(0.26, 0.18, k), { rz: mix(0, DESK, k), ...o });
    const fuse = (x, y, left, tint, alpha) => {
      quad(null, { x, y, w: 0.4, h: 0.022, round: 0.011, tint: DIM, alpha });
      if (left > 0) { const w = Math.max(0.028, 0.4 * left), end = x - 0.2 + w, f = 0.8 + 0.2 * Math.sin(t * 23); quad(null, { x: x - 0.2 + w / 2, y, w, h: 0.03, round: 0.015, tint, alpha }); if (tint === FIRE) { dot(end, y, 0.09 * f, FIRE, 0.45 * alpha); dot(end, y, 0.04, [1, 0.95, 0.75, 1], alpha); } }
    };

    const slow = 1 - ramp(p, 0.65, 0.69);
    if (slow) {
      const k = ramp(p, 0.04, 0.18), left = 1 - span(p, 0.05, 0.33), on = ramp(p, 0.03, 0.06) * slow;
      fly(k, 0, 0, { alpha: on });
      const x = mix(sx, dx, k), y = mix(sy, dy, k) + Math.sin(k * Math.PI) * 0.2 + 0.18;
      fuse(x, y, left, FIRE, on); if (!left) quad(null, { x, y, w: 0.4, h: 0.03, round: 0.015, tint: RED, alpha: on });
      label(left ? "3 s" : "0 s", x, y + 0.14, left ? C.yellow : C.red, on * (1 - ramp(p, 0.37, 0.4)));
      // Still reading.
      for (let i = 0; i < 3; i++) dot(hx + (i - 1) * 0.08, hy + 0.2, 0.045, GREEN, ramp(p, 0.2, 0.25) * slow * (0.35 + 0.65 * Math.max(0, Math.sin(t * 4 - i))));
      [[0.36, -0.2, 0.06], [0.43, -0.4, 0.12]].forEach(([from, ox, oy]) => { const c = ramp(p, from, from + 0.09); if (c) fly(c, ox, oy, { alpha: ramp(c, 0, 0.2) * slow }); });
      [[0.5, -0.09], [0.56, 0.09]].forEach(([from, ox]) => { const c = ramp(p, from, from + 0.07); if (c) letter(mix(dx, px + ox, c), mix(dy, py, c) + Math.sin(c * Math.PI) * 0.22, 0.17, { tint: [0.6, 1, 0.75, 1], alpha: ramp(c, 0, 0.2) * slow }); });
      label("too slow: asked again", -0.4, -0.62, C.red, ramp(p, 0.37, 0.41) * slow);
      label("answered twice", px + 0.06, py + 0.26, C.red, ramp(p, 0.6, 0.64) * slow);
    }

    const good = ramp(p, 0.69, 0.72);
    if (good) {
      const k = ramp(p, 0.7, 0.79), got = ramp(p, 0.8, 0.83), outFuse = ramp(p, 0.85, 0.89), work = ramp(p, 0.88, 0.96);
      const [mx, my] = at(0.49, 0.63, z, b);
      glow(mx, my + 0.04, [0.75, 1, 0.85, 1], work * 0.6, 0.85);
      fly(k, 0, 0, { alpha: good });
      if (work) {
        const y = dy + 0.04 + 0.2 * work;
        quad(null, { x: dx, y, w: 0.15, h: 0.2, round: 0.012, tint: [0.96, 0.95, 0.9, 1], alpha: work });
        for (let i = 0; i < 4; i++) quad(null, { x: dx, y: y + 0.055 - i * 0.036, w: 0.1, h: 0.012, round: 0.006, tint: DIM, alpha: work });
      }
      const x = mix(sx, dx, k), y = mix(sy, dy, k) + Math.sin(k * Math.PI) * 0.2 + 0.18;
      fuse(x, y, 1 - span(p, 0.7, 0.85) * 0.45, got > 0.5 ? GREEN : FIRE, good * (1 - outFuse));
      label("3 s", x, y + 0.14, C.yellow, good * (1 - got));
      label("got it", x, y + 0.14, C.green, got);
    }
  }

  // The desk: the first letter goes into the tray, its twin is turned away.
  const Z = 1.15, TRAY = [0.543, 0.588];
  function once(p, t) {
    const b = bob(t), [tx, ty] = at(...TRAY, Z, b), drop = ramp(p, 0.07, 0.3);
    room("desk", Z, b);
    numbered(mix(tx + 0.55, tx, drop), mix(ty + 0.6, ty, drop), mix(0.46, 0.36, drop), { rz: -0.4 * (1 - drop) });
    label("runs", tx + 0.4, ty - 0.08, C.text, ramp(p, 0.26, 0.34));
    const inn = span(p, 0.5, 0.66), off = span(p, 0.66, 0.84);
    if (inn) {
      const x = off ? tx - 0.62 * out(off) : mix(tx - 0.85, tx - 0.03, soft(inn)), y = off ? ty + 0.2 + 0.22 * Math.sin(off * 2.4) : mix(ty + 0.55, ty + 0.2, inn * inn);
      numbered(x, y, 0.36, { rz: off * 0.5, tint: [1, 0.55, 0.5, ramp(off, 0, 0.2)], alpha: ramp(inn, 0, 0.25) });
      label("same number: ignored", x + 0.12 * off, y + 0.24, C.red, ramp(off, 0, 0.3));
    }
  }
  // A worker takes the letter and falls. The lease runs out and a second one takes the same letter.
  function lease(p, t) {
    const b = bob(t), [tx, ty] = at(...TRAY, Z, b), [hx, hy] = at(0.53, 0.53, Z, b);
    const fall = ramp(p, 0.2, 0.3), come = ramp(p, 0.7, 0.8);
    if (come < 1) cross("desk", "fallen", fall, Z, b);
    if (come > 0) room("second", Z, b, come);
    const take = ramp(p, 0.05, 0.17) * (1 - ramp(p, 0.22, 0.32)), again = ramp(p, 0.8, 0.9), k = Math.max(take, again);
    numbered(mix(tx, hx, k), mix(ty, hy, k), 0.34, { rz: 0.15 * k });
    label("running", tx + 0.56, ty - 0.04, C.yellow, ramp(p, 0.12, 0.18) * (1 - ramp(p, 0.31, 0.35)));
    label("worker killed", -0.62, -0.8, C.red, ramp(p, 0.26, 0.33) * (1 - ramp(p, 0.68, 0.72)));
    const clock = span(p, 0.37, 0.65), show = ramp(p, 0.34, 0.39) * (1 - ramp(p, 0.68, 0.72)), secs = Math.round((1 - clock) * 15) * 20;
    for (let i = 0; i < 20 && show; i++) { const a = (i / 20) * Math.PI * 2, on = i / 20 < 1 - clock; dot(tx + Math.sin(a) * 0.25, ty + Math.cos(a) * 0.17, on ? 0.035 : 0.022, on ? FIRE : DIM, show); }
    label(secs ? "lease " + secs + " s" : "lease over", tx + 0.08, ty + 0.34, C.yellow, show);
    label("attempt 2", hx + 0.28, hy + 0.3, C.green, again);
  }

  // Morning. The person who asked gets one answer. The first worker wakes up with the same job and is too late.
  function answer(p, t) {
    const z = OFFICE, b = bob(t), go = ramp(p, 0.08, 0.38), back = ramp(p, 0.52, 0.6);
    cross("morning", "late", back, z, b);
    const [ax, ay] = at(0.49, 0.62, z, b), [zx, zy] = at(0.483, 0.47, z, b);
    letter(mix(ax, zx, go), mix(ay, zy, go) + Math.sin(go * Math.PI) * 0.3, mix(0.24, 0.17, go), { rz: Math.sin(go * Math.PI) * -0.3 });
    label("one answer", zx + 0.1, zy + 0.3, C.green, ramp(p, 0.34, 0.42));
    const has = ramp(p, 0.58, 0.63), go2 = ramp(p, 0.65, 0.77), fall = span(p, 0.82, 0.92);
    if (has) {
      const [fx, fy] = at(0.415, 0.6, z, b), [mx, my] = at(0.45, 0.5, z, b), [lx, ly] = at(0.44, 0.76, z, b);
      const x = fall ? mix(mx, lx, fall) : mix(fx, mx, go2), y = fall ? mix(my, ly, fall * fall) : mix(fy, my, go2) + Math.sin(go2 * Math.PI) * 0.08;
      numbered(x, y, 0.28, { tint: [1, 0.55, 0.5, ramp(p, 0.76, 0.8)], rz: -0.5 * fall, alpha: has });
      label("too late", -0.56, 0.06, C.red, ramp(p, 0.76, 0.81));
    }
  }

  // Night again, designed and not built: alerts arrive unasked, most are put aside, one gets a quiet offer.
  function watch(p, t) {
    const z = OFFICE, b = bob(t), red = ramp(p, 0.08, 0.2), many = ramp(p, 0.53, 0.68);
    cross("night", "alarm", red, z, b);
    if (many > 0) room("ghosts", z, b, many);
    const [lx, ly] = at(0.398, 0.31, z, b), [dx, dy] = at(0.54, 0.687, z, b), [sx, sy] = at(0.669, 0.527, z, b);
    for (let i = 0; i < 4; i++) {
      const go = ramp(p, 0.16 + i * 0.05, 0.27 + i * 0.05), kept = i === 3, aside = kept ? 0 : ramp(p, 0.3 + i * 0.05, 0.38 + i * 0.05);
      if (!go) continue;
      const ex = mix(dx, -0.42 + i * 0.05, aside), ey = mix(dy + 0.06, -0.52 + i * 0.045, aside);
      const x = mix(lx, ex, go), y = mix(ly, ey, go) + Math.sin(go * Math.PI) * 0.18, turn = kept ? ramp(p, 0.4, 0.45) : 0;
      const gone = kept ? ramp(p, 0.43, 0.46) : 0, tint = RED.map((c, j) => mix(mix(c, DIM[j] * 2, aside), GREEN[j], turn));
      quad(null, { x, y, w: 0.17, h: 0.11, round: 0.018, tint, alpha: ramp(go, 0, 0.2) * (1 - gone) });
      for (let n = 0; n < 2; n++) quad(null, { x, y: y + 0.018 - n * 0.036, w: 0.11, h: 0.014, round: 0.007, tint: [0.06, 0.08, 0.1, 1], alpha: ramp(go, 0, 0.2) * (1 - gone) });
    }
    const offer = ramp(p, 0.43, 0.5);
    if (offer) {
      const x = mix(dx, sx - 0.06, offer), y = mix(dy + 0.06, sy + 0.08, offer) + Math.sin(offer * Math.PI) * 0.2;
      quad(null, { x, y, w: 0.18, h: 0.12, round: 0.02, tint: GREEN });
      for (let n = 0; n < 2; n++) quad(null, { x, y: y + 0.02 - n * 0.04, w: 0.12, h: 0.016, round: 0.008, tint: [0.06, 0.15, 0.1, 1] });
      label("want me to look?", sx - 0.14, sy + 0.27, C.green, ramp(p, 0.47, 0.51));
    }
    label("alert", lx, ly + 0.17, C.red, red * (0.75 + 0.25 * Math.sin(t * 5)));
    label("nobody asked", -0.52, -0.3, C.text, ramp(p, 0.2, 0.26) * (1 - ramp(p, 0.42, 0.47)));
    label("designed, not built", 0.06, -0.76, C.yellow);
  }

  const L = ["mention/letter"];
  return [
    { need: ["mention/night"], draw: night, x: 0.6 }, { need: ["mention/night", "mention/awake", ...L], draw: ack, x: 0.6 }, { need: ["mention/desk", ...L], draw: once, x: 0.6 },
    { need: ["mention/desk", "mention/fallen", "mention/second", ...L], draw: lease, x: 0.6 }, { need: ["mention/morning", "mention/late", ...L], draw: answer, x: 0.6 },
    { need: ["mention/night", "mention/alarm", "mention/ghosts"], draw: watch, x: 0.6 }];
};
