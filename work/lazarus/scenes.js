import { FW, mix, ramp, span } from "/film.js";
import { C, box, font, text } from "/ui.js";

const AMBER = [1, 0.68, 0.3, 1], OK = [0.5, 0.85, 0.58, 1], NO = [1, 0.47, 0.4, 1];
const Z = 0.64;
const MEASURE = new OffscreenCanvas(1, 1).getContext("2d");
// The 24 memory chips of the card and the 24 slots of the disk, as fractions of the picture.
const ACROSS = [0.234, 0.258, 0.282, 0.306, 0.329, 0.351], DOWN = [0.375, 0.425, 0.475, 0.525, 0.574, 0.625];
const CHIPS = [...ACROSS.map((u) => [u, 0.314]), ...DOWN.map((v) => [0.376, v]), ...[...ACROSS].reverse().map((u) => [u, 0.682]), ...[...DOWN].reverse().map((v) => [0.206, v])];
const SLOTS = [0.355, 0.455, 0.55, 0.65].flatMap((v) => [0.639, 0.676, 0.716, 0.757, 0.799, 0.846].map((u) => [u, v]));
// A block on its way along the cable, from chip to slot.
const CABLE = [0.505, 0.49];
const along = (from, to, k) => {
  const [a, b, i] = k < 0.5 ? [from, CABLE, k * 2] : [CABLE, to, k * 2 - 1];
  return [mix(a[0], b[0], i), mix(a[1], b[1], i)];
};

export default ({ quad, frame, screen, bob }) => {
  // A place in a full picture.
  const at = (u, v, t, z = Z) => [(u - 0.5) * FW * z, (0.5 - v) * 2 * z + bob(t)];
  const pic = (name, t, o = {}, z = Z) => frame("lazarus/" + name, { w: FW * z, y: bob(t), ...o });
  const label = (id, lines, x, y, color = C.copper, alpha = 1) => {
    if (alpha <= 0) return;
    font(MEASURE, 56, 600);
    const h = 40 + lines.length * 66, w = Math.ceil(Math.max(...lines.map((l) => MEASURE.measureText(l).width))) + 72;
    screen("lz-" + id, w, h, lines.join() + color + w, (g) => {
      box(g, 2, 2, w - 4, h - 4, 30, "rgba(13,16,23,0.92)", color, 3); font(g, 56, 600);
      lines.forEach((l, i) => text(g, l, w / 2, 78 + i * 66, i ? C.text : color, "center"));
    });
    quad("lz-" + id, { x, y, w: w * 0.00145, alpha });
  };
  const block = (x, y, o) => quad(null, { x, y, w: 0.05, h: 0.065, round: 0.01, tint: AMBER, ...o });

  // The short cable is the process's link to the GPU. off is how far it is pulled out.
  function link(t, off, dim = 0) {
    const [x, y] = at(0.16, 0.755, t);
    quad("lazarus/link", { x: x - off * 0.04, y: y - 0.17 - off * 0.13, w: 0.09, rz: -off * 0.35, light: (1 - 0.6 * off) * (1 - 0.3 * dim) });
  }
  function running(p, t) {
    pic("a", t, { light: 1 + 0.06 * Math.sin(t * 2.4) });
    CHIPS.forEach(([u, v], i) => { const [x, y] = at(u, v, t); block(x, y, { alpha: 0.25 * Math.max(0, Math.sin(t * 3 - i * 0.52)) }); });
    link(t, 0);
    label("gpu", ["GPU at work"], ...at(0.29, 0.14, t));
    label("disk", ["disk, empty"], ...at(0.74, 0.18, t));
  }
  // Each chip's contents travel down the cable to its own slot on the disk.
  function save(p, t) {
    pic("a", t, { light: 1 + 0.04 * Math.sin(t * 2.4) });
    SLOTS.forEach((to, i) => { if (p >= 0.3 + i * 0.019) pic("b", t, { ring: [...to, 0.045, 0.012] }); });
    pic("b", t, { alpha: ramp(p, 0.72, 0.8), light: 1 + 0.05 * Math.sin(t * 1.7) });
    link(t, 0);
    SLOTS.forEach((to, i) => {
      const k = span(p, 0.12 + i * 0.019, 0.3 + i * 0.019);
      if (k > 0 && k < 1) block(...at(...along(CHIPS[i], to, k), t), { alpha: 1 });
    });
    label("gpu", ["GPU memory"], ...at(0.29, 0.14, t));
    label("disk", ["disk"], ...at(0.74, 0.18, t));
    label("state", ["1,000 steps done", "4 MiB of numbers"], ...at(0.52, 0.82, t), C.copper, ramp(p, 0.08, 0.16));
  }
  function off(p, t) {
    const cut = ramp(p, 0.14, 0.28), pull = ramp(p, 0.52, 0.64);
    if (cut < 1) pic("b", t);
    pic("c", t, { alpha: cut, light: 1 + 0.08 * Math.sin(t * 1.8) });
    link(t, pull, cut);
    label("kill", ["process gone"], ...at(0.29, 0.14, t), C.red, cut);
    label("kept", ["on disk", "bytes stay"], ...at(0.74, 0.14, t), C.green, cut);
    label("handles", ["old link to", "the GPU: gone"], -0.28, -0.57 + bob(t), C.red, pull);
  }
  // A card on its own. lit(i) is how bright chip i is.
  function card(x, t, lit, y = 0.1, w = 0.82, light = 1, alpha = 1) {
    const b = bob(t) + y;
    quad("lazarus/dead", { x, y: b, w, black: 1, alpha });
    CHIPS.forEach(([u, v], i) => { const a = lit(i) * light * alpha; if (a > 0) quad("lazarus/lit", { x, y: b, w, alpha: a, ring: [(u - 0.07) / 0.365, (v - 0.2) / 0.72, 0.045, 0.015] }); });
  }
  // The dark card gets its work back from the disk; a small one beside it starts over.
  function back(p, t) {
    const plug = ramp(p, 0.4, 0.5), done = ramp(p, 0.6, 0.65);
    if (done < 1) pic("c", t);
    pic("b", t, { alpha: done, light: 1 + 0.05 * Math.sin(t * 2.4) });
    link(t, 1 - plug, 1 - done);
    SLOTS.forEach((from, i) => {
      const k = span(p, 0.52 + i * 0.001, 0.61 + i * 0.001);
      if (k > 0 && k < 1) block(...at(...along(CHIPS[i], from, 1 - k), t), { alpha: 1 });
    });
    const slow = span(p, 0.1, 0.46) * 24;
    card(0.08, t, (i) => ramp(slow - i, 0, 1), -0.66, 0.32);
    label("cold", ["start over", "562.7 ms"], 0.6, -0.66 + bob(t), C.red, ramp(p, 0.1, 0.18));
    label("warm", ["load: 8.8 ms"], ...at(0.74, 0.18, t), C.green, done);
    label("new", ["new link"], -0.42, -0.57 + bob(t), C.green, plug);
  }
  // One run goes straight through, the other stops halfway. Both end on the same card.
  function proof(p, t) {
    const left = span(p, 0.05, 0.35) * 24, right = span(p, 0.05, 0.2) * 12 + span(p, 0.31, 0.46) * 12;
    const dark = ramp(p, 0.2, 0.22) * (1 - ramp(p, 0.3, 0.32)), same = ramp(p, 0.47, 0.51), join = ramp(p, 0.56, 0.68);
    card(-0.46 * (1 - join), t, (i) => ramp(left - i, 0, 1));
    if (join < 1) card(0.46 * (1 - join), t, (i) => ramp(right - i, 0, 1), 0.1, 0.82, 1 - dark, 1 - ramp(join, 0.8, 1));
    const sum = same ? "981f3767e37c2b00" : "running", col = same ? C.green : C.copper, two = 1 - ramp(join, 0, 0.3);
    label("ref", ["never stopped", sum], -0.49, -0.66, col, two);
    label("res", dark > 0.5 ? ["stopped at", "step 1,000"] : ["stopped, resumed", sum], 0.49, -0.66, dark > 0.5 ? C.red : col, two);
    label("one", ["981f3767e37c2b00", p < 0.74 ? "twice" : "virtual GPU too"], 0, -0.66, C.green, ramp(join, 0.7, 1));
  }
  function space(p, t) {
    const z = 0.6, empty = ramp(p, 0.08, 0.18), mapped = ramp(p, 0.4, 0.5), keep = ramp(p, 0.68, 0.8);
    pic("ware", t, { light: 1.15 - 0.6 * keep }, z);
    if (mapped) pic("ware", t, { ring: [0.19, 0.45, 0.07, 0.05], alpha: mapped, light: 2 - 0.9 * keep }, z);
    if (keep) pic("ware", t, { ring: [0.63, 0.7, 0.1, 0.06], alpha: keep, light: 1.2 + 0.15 * Math.sin(t * 2.2) }, z);
    // A short line from a label to the place it names.
    const lead = (u, v0, v1, color, alpha) => { const [x, y0] = at(u, v0, t, z), [, y1] = at(u, v1, t, z); quad(null, { x, y: (y0 + y1) / 2, w: 0.008, h: Math.abs(y0 - y1), tint: color, alpha }); };
    lead(0.19, 0.22, 0.37, AMBER, mapped);
    lead(0.63, 0.77, 0.93, OK, keep);
    label("empty", ["empty: 409 GiB"], ...at(0.6, 0.06, t, z), C.muted, empty);
    label("mapped", ["on disk already", "6.1 GiB"], ...at(0.22, 0.15, t, z), C.copper, mapped);
    label("keep", ["worth saving", "85 MiB"], ...at(0.6, 1, t, z), C.green, keep);
  }
  function boot(p, t) {
    const z = 0.78, moved = ramp(p, 0.46, 0.5), dark = ramp(p, 0.38, 0.42) * (1 - ramp(p, 0.54, 0.6)), no = ramp(p, 0.68, 0.76);
    const light = 1 - 0.85 * dark + 0.04 * Math.sin(t * 1.6);
    if (moved < 1) pic("shelf", t, { light }, z);
    pic("shelf2", t, { alpha: moved, light }, z);
    // The note still points at the second box.
    const [x, y] = at(0.382, 0.27, t, z);
    quad(null, { x, y: y + Math.sin(t * 3) * 0.015, w: 0.07, h: 0.07, round: 0.012, rz: Math.PI / 4, tint: no ? NO : OK, alpha: 0.95 });
    label("note", ["my note: box 2"], x, y + 0.2, no > 0.5 ? C.red : C.copper);
    label("reboot", ["restart"], ...at(0.5, 0.86, t, z), C.yellow, dark);
    label("found", [no > 0.5 ? "refused to load" : "found it"], ...at(0.5, 0.86, t, z), no > 0.5 ? C.red : C.green, no > 0.5 ? no : ramp(p, 0.12, 0.22) * (1 - ramp(p, 0.34, 0.38)));
  }
  const scene = (draw, ...names) => ({ need: names.map((n) => "lazarus/" + n), draw, x: 0.6 });
  return [
    { ...scene(running, "a", "link"), join: true }, scene(save, "a", "b", "link"), scene(off, "b", "c", "link"), scene(back, "c", "b", "link", "lit", "dead"),
    scene(proof, "lit", "dead"), { ...scene(space, "ware"), x: 0.56 }, scene(boot, "shelf", "shelf2")];
};
