import { FW, mix, ramp, soft, span } from "/film.js";
import { C, tagger } from "/ui.js";

const AMBER = [1, 0.68, 0.3, 1], OK = [0.5, 0.85, 0.58, 1], NO = [1, 0.47, 0.4, 1];
const Z = 0.64;
const during = (p, a, b = 9, f = 0.14) => ramp(p, a, a + f) * (1 - ramp(p, b - f, b));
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

export default (kit) => {
  const { quad, frame, bob } = kit, tag = tagger(kit);
  // A place in a full picture.
  const at = (u, v, t, z = Z) => [(u - 0.5) * FW * z, (0.5 - v) * 2 * z + bob(t)];
  const pic = (name, t, o = {}, z = Z) => frame("lazarus/" + name, { w: FW * z, y: bob(t), ...o });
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
    tag("GPU at work", at(0.29, 0.28, t), 0, 0.32, { color: C.copper });
    tag("disk, empty", at(0.74, 0.28, t), 0, 0.32);
  }
  // Each chip's contents travel down the cable to its own slot on the disk.
  function save(p, t) {
    pic("a", t, { light: 1 + 0.04 * Math.sin(t * 2.4) });
    SLOTS.forEach((to, i) => { const on = ramp(p, 0.27 + i * 0.019, 0.35 + i * 0.019); if (on) pic("b", t, { ring: [...to, 0.045, 0.012], alpha: on }); });
    pic("b", t, { alpha: ramp(p, 0.72, 0.86), light: 1 + 0.05 * Math.sin(t * 1.7) });
    link(t, 0);
    SLOTS.forEach((to, i) => {
      const k = span(p, 0.12 + i * 0.019, 0.3 + i * 0.019);
      if (k > 0 && k < 1) block(...at(...along(CHIPS[i], to, soft(k)), t), { alpha: ramp(k, 0, 0.15) * (1 - ramp(k, 0.85, 1)) });
    });
    tag("GPU memory", at(0.29, 0.28, t), 0, 0.32, { color: C.copper });
    tag("disk", at(0.74, 0.28, t), 0, 0.32);
    tag("1,000 steps done", at(0.505, 0.49, t), 0, -0.48, { color: C.copper, alpha: during(p, 0.08, 0.52) });
    tag("a plain write", at(0.505, 0.49, t), 0, -0.48, { color: C.green, alpha: during(p, 0.52) });
  }
  function off(p, t) {
    const cut = ramp(p, 0.14, 0.28), pull = ramp(p, 0.52, 0.68);
    if (cut < 1) pic("b", t);
    pic("c", t, { alpha: cut, light: 1 + 0.08 * Math.sin(t * 1.8) });
    link(t, pull, cut);
    tag("process gone", at(0.29, 0.28, t), 0, 0.32, { color: C.red, alpha: cut });
    tag("bytes stay", at(0.74, 0.28, t), 0, 0.32, { color: C.green, alpha: cut });
    tag("GPU link gone", [-0.79, -0.48 + bob(t)], 0.43, -0.18, { color: C.red, alpha: pull });
  }
  // A card on its own. lit(i) is how bright chip i is.
  function card(x, t, lit, y = 0.1, w = 0.82, light = 1, alpha = 1) {
    const b = bob(t) + y;
    quad("lazarus/dead", { x, y: b, w, black: 1, alpha });
    CHIPS.forEach(([u, v], i) => { const a = lit(i) * light * alpha; if (a > 0) quad("lazarus/lit", { x, y: b, w, alpha: a, ring: [(u - 0.07) / 0.365, (v - 0.2) / 0.72, 0.045, 0.015] }); });
  }
  // The dark card gets its work back from the disk; a small one beside it starts over.
  function back(p, t) {
    const plug = ramp(p, 0.38, 0.52), done = ramp(p, 0.6, 0.74);
    if (done < 1) pic("c", t);
    pic("b", t, { alpha: done, light: 1 + 0.05 * Math.sin(t * 2.4) });
    link(t, 1 - plug, 1 - done);
    SLOTS.forEach((from, i) => {
      const k = span(p, 0.5 + i * 0.004, 0.64 + i * 0.004);
      if (k > 0 && k < 1) block(...at(...along(CHIPS[i], from, 1 - soft(k)), t), { alpha: ramp(k, 0, 0.15) * (1 - ramp(k, 0.85, 1)) });
    });
    const slow = span(p, 0.1, 0.46) * 24;
    card(0.08, t, (i) => ramp(slow - i, 0, 1), -0.66, 0.32, 1, ramp(p, 0.02, 0.16));
    tag("redo: 562.7 ms", [0.2, -0.66 + bob(t)], 0.37, 0, { color: C.red, alpha: ramp(p, 0.1, 0.24) });
    tag("load: 8.8 ms", at(0.74, 0.28, t), 0, 0.32, { color: C.green, alpha: done });
    tag("new link", at(0.17, 0.78, t), 0.32, -0.16, { color: C.green, alpha: plug });
    tag("on from step 1,000", at(0.29, 0.28, t), 0, 0.32, { color: C.green, alpha: ramp(p, 0.72, 0.86) });
  }
  // One run goes straight through, the other stops halfway. Both end on the same card.
  function proof(p, t) {
    const left = span(p, 0.05, 0.35) * 24, right = span(p, 0.05, 0.2) * 12 + span(p, 0.31, 0.46) * 12;
    const dark = ramp(p, 0.16, 0.3) * (1 - ramp(p, 0.3, 0.44)), join = ramp(p, 0.56, 0.72);
    card(-0.46 * (1 - join), t, (i) => ramp(left - i, 0, 1));
    if (join < 1) card(0.46 * (1 - join), t, (i) => ramp(right - i, 0, 1), 0.1, 0.82, 1 - dark, 1 - ramp(join, 0.8, 1));
    const left1 = [-0.46, -0.34], right1 = [0.46, -0.34];
    tag("never stopped", left1, 0, -0.32, { color: C.copper, alpha: 1 - ramp(p, 0.56, 0.7) });
    tag("stopped at 1,000", right1, 0, -0.32, { color: C.red, alpha: during(p, 0.16, 0.36, 0.08) });
    tag("new process", right1, 0, -0.32, { color: C.copper, alpha: during(p, 0.36, 0.7, 0.1) });
    tag("same checksum", [0, 0.44], 0, 0.3, { color: C.green, alpha: during(p, 0.46, 0.76) });
    tag("virtual GPU too", [0, 0.44], 0, 0.3, { color: C.green, alpha: during(p, 0.76) });
    tag("981f3767e37c2b00", [0, -0.34], 0, -0.32, { color: C.green, alpha: ramp(p, 0.68, 0.82) });
  }
  function space(p, t) {
    const z = 0.6, empty = ramp(p, 0.06, 0.2), mapped = ramp(p, 0.4, 0.54), keep = ramp(p, 0.68, 0.82);
    pic("ware", t, { light: 1.15 - 0.6 * keep }, z);
    if (mapped) pic("ware", t, { ring: [0.19, 0.45, 0.07, 0.05], alpha: mapped, light: 2 - 0.9 * keep }, z);
    if (keep) pic("ware", t, { ring: [0.63, 0.7, 0.1, 0.06], alpha: keep, light: 1.2 + 0.15 * Math.sin(t * 2.2) }, z);
    tag("409 GiB empty", at(0.6, 0.3, t, z), 0, 0.44, { alpha: empty });
    tag("6.1 GiB, mappable", at(0.19, 0.43, t, z), 0.14, 0.5, { color: C.copper, alpha: mapped });
    tag("85 MiB to save", at(0.63, 0.7, t, z), 0.18, -0.4, { color: C.green, alpha: keep });
  }
  function boot(p, t) {
    const z = 0.78, moved = ramp(p, 0.43, 0.57), dark = during(p, 0.34, 0.66), no = ramp(p, 0.66, 0.8);
    const light = 1 - 0.85 * dark + 0.04 * Math.sin(t * 1.6);
    if (moved < 1) pic("shelf", t, { light }, z);
    pic("shelf2", t, { alpha: moved, light }, z);
    // The note still points at the second box.
    const [x, y] = at(0.382, 0.27, t, z);
    quad(null, { x, y: y + Math.sin(t * 3) * 0.015, w: 0.07, h: 0.07, round: 0.012, rz: Math.PI / 4, tint: OK.map((c, i) => mix(c, NO[i], no)), alpha: 0.95 });
    tag("my note: box 2", [x, y], 0, 0.22, { color: C.copper });
    tag("found it", at(0.4, 0.62, t, z), 0.35, -0.38, { color: C.green, alpha: during(p, 0.06, 0.38, 0.1) });
    tag("restart", at(0.5, 0.65, t, z), 0, -0.33, { color: C.yellow, alpha: during(p, 0.38, 0.6, 0.08) });
    tag("libraries moved", at(0.62, 0.36, t, z), 0.18, 0.36, { alpha: ramp(p, 0.5, 0.64) });
    tag("refused to load", at(0.5, 0.65, t, z), 0, -0.33, { color: C.red, alpha: no });
  }
  const scene = (draw, ...names) => ({ need: names.map((n) => "lazarus/" + n), draw, x: 0.6 });
  return [
    { ...scene(running, "a", "link"), join: true }, scene(save, "a", "b", "link"), scene(off, "b", "c", "link"), scene(back, "c", "b", "link", "lit", "dead"),
    scene(proof, "lit", "dead"), { ...scene(space, "ware"), x: 0.56 }, scene(boot, "shelf", "shelf2")];
};
