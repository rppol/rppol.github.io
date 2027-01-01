import { FW, clamp, mix, out, ramp, soft, span } from "/film.js";
import { C, tagger } from "/ui.js";

export default (kit) => {
  const { quad, frame, bob } = kit, tag = tagger(kit);
  const during = (p, a, b = 9) => ramp(p, a, a + 0.1) * (1 - ramp(p, b - 0.1, b));
  // A place in a picture drawn at zoom Z and height oy, given in the pixels of an 800 x 450 copy of it.
  const at = (Z, oy, px, py) => [(px / 800 - 0.5) * FW * Z, (0.5 - py / 450) * 2 * Z + oy];
  const state = (name, Z, oy, alpha = 1, light = 1) => { if (alpha > 0.003) frame("atrium/" + name, { w: FW * Z, y: oy, alpha, light }); };

  // The options the agents bring: cut-out, where it hovers, width.
  const OPTIONS = { rsofa: [-0.78, 0.47, 0.42], gsofa: [-0.46, 0.64, 0.4], tround: [-0.12, 0.66, 0.19], tglass: [0.14, 0.68, 0.22], lamp: [0.37, 0.62, 0.12], ssofa: [0.68, 0.5, 0.42] };
  const sway = (name, t) => Math.sin(t * 0.9 + Object.keys(OPTIONS).indexOf(name) * 1.3) * 0.014;
  // One option on its way from its hover place (u = 0) into the room (u = 1).
  function option(name, t, u, to, alpha) {
    const [x, y, w] = OPTIONS[name], v = soft(u);
    quad("atrium/" + name, { x: to ? mix(x, to[0], v) : x, y: (to ? mix(y, to[1], v) : y) + sway(name, t) * (1 - v) + Math.sin(Math.PI * v) * 0.12, w: w * (to ? mix(1, 1.15, v) : 1), alpha });
  }
  // The room with the agents: one size and height for asking and trying, so it doesn't jump.
  const ROOM = 0.84, low = (t) => bob(t) - 0.2;

  function hero(p, t) {
    const Z = mix(1.05, 1, soft(p)), oy = bob(t);
    state("right", Z, oy);
    tag("agents propose", at(Z, oy, 352, 325), -0.36, -0.26, { color: "#6fe0df" });
    tag("geometry decides", at(Z, oy, 555, 268), -0.17, 0.65, { color: C.green });
  }

  function ask(p, t) {
    const Z = ROOM, oy = low(t), come = ramp(p, 0.48, 0.62), cold = ramp(p, 0.82, 0.96);
    state("people", Z, oy); state("pick", Z, oy, come);
    const man = at(Z, oy, 390, 240), woman = at(Z, oy, 414, 240);
    tag("warm, 8,000 SAR", man, -0.5, 0.5, { color: C.yellow, alpha: during(p, 0.06, 0.52) });
    tag("seating only?", woman, 0.45, 0.28, { color: C.blue, alpha: during(p, 0.22, 0.52) });
    tag("no, everything", man, -0.4, -0.4, { color: C.yellow, alpha: during(p, 0.32, 0.52) });
    Object.keys(OPTIONS).forEach((name, i) => {
      const u = out(span(p, 0.54 + i * 0.03, 0.7 + i * 0.03)), [x, y, w] = OPTIONS[name], no = name === "tglass" ? cold : 0;
      if (u) quad("atrium/" + name, { x: x * mix(1.8, 1, u), y: y + (1 - u) * 0.5 + sway(name, t) - no * 0.16, w, alpha: u * (1 - 0.35 * no), light: 1 - 0.65 * no });
    });
    const who = (i) => during(p, 0.58 + i * 0.02, 0.84);
    tag("intake", at(Z, oy, 350, 285), -0.42, -0.22, { color: "#6fe0df", alpha: who(0) });
    tag("sourcing", at(Z, oy, 401, 220), 0, 0.3, { color: C.yellow, alpha: who(1) });
    tag("layout", at(Z, oy, 450, 285), 0.42, -0.22, { color: "#c7a1ff", alpha: who(2) });
    tag("990 SAR", [-0.46, 0.55], 0, -0.2, { alpha: during(p, 0.8) });
    tag("1,883 SAR", [0.65, 0.42], 0, -0.2, { alpha: during(p, 0.83) });
    tag("not warm", [0.14, 0.48], 0, -0.22, { color: C.red, alpha: cold });
  }

  // Wrong sofa in front of the door: red, and back. Then the pieces that belong together: green.
  function tryout(p, t) {
    const Z = ROOM, oy = low(t), red = ramp(p, 0.2, 0.34) * (1 - ramp(p, 0.42, 0.56)), green = ramp(p, 0.7, 0.86);
    state("pick", Z, oy); state("wrong", Z, oy, red, 1 + 0.08 * Math.sin(t * 5) * red); state("right", Z, oy, green);
    const bad = at(Z, oy, 300, 252), go = span(p, 0.08, 0.28), back = span(p, 0.46, 0.62), take = span(p, 0.6, 0.76), rest = 1 - ramp(p, 0.68, 0.84);
    option("lamp", t, 0, null, rest); option("ssofa", t, 0, null, rest);
    option("rsofa", t, go * (1 - back), bad, (1 - ramp(red, 0.3, 1)) * rest);
    option("gsofa", t, take, at(Z, oy, 345, 232), rest); option("tround", t, span(p, 0.63, 0.78), at(Z, oy, 392, 258), rest);
    tag("blocks the door", at(Z, oy, 250, 200), -0.06, 0.36, { color: C.red, alpha: during(p, 0.2, 0.48) });
    tag("goes back", [-0.78, 0.36], 0.14, -0.24, { color: C.muted, alpha: during(p, 0.46, 0.66) });
    tag("Python measures gaps", at(Z, oy, 420, 330), 0.1, -0.09, { color: C.blue, alpha: during(p, 0.36, 0.68) });
    tag("sofa fits", at(Z, oy, 325, 210), -0.3, 0.42, { color: C.green, alpha: during(p, 0.76) });
    tag("table within reach", at(Z, oy, 394, 252), 0.05, 0.75, { color: C.green, alpha: during(p, 0.8) });
    tag("walkway free", at(Z, oy, 555, 268), -0.07, 0.45, { color: C.green, alpha: during(p, 0.84) });
  }

  // The room that comes out, with what each piece costs.
  function budget(p, t) {
    const Z = 1.02, oy = bob(t) - 0.04, beat2 = ramp(p, 0.5, 0.64), pt = (x, y) => at(Z, oy, x, y);
    state("result", Z, oy, 1, 1 + 0.05 * Math.sin(t * 1.3));
    [["sofa 990", 320, 222, -0.34, 0.46], ["lamp 150", 380, 148, -0.02, 0.38], ["coffee table 799", 390, 255, -0.3, -0.5], ["dining 540", 525, 232, 0.08, 0.46]].forEach(([s, x, y, dx, dy], i) => {
      tag(s, pt(x, y), dx, dy, { alpha: during(p, i < 2 ? 0.06 + i * 0.05 : 0.22 + i * 0.05, i < 2 ? 0.36 : 0.56) });
    });
    if (beat2) {
      const spent = mix(0, 2479 / 8000, ramp(p, 0.6, 0.8)), y = -0.76 + oy;
      quad(null, { x: 0, y, w: 1.5, h: 0.07, round: 0.035, tint: [0.16, 0.18, 0.23, 1], alpha: beat2 });
      if (spent > 0.01) quad(null, { x: -0.75 + spent * 0.75, y, w: spent * 1.5, h: 0.07, round: 0.035, tint: [0.49, 0.83, 0.57, 1], alpha: beat2 });
      tag("2,479 of 8,000 SAR", [-0.5, y], 0.2, 0.15, { color: C.green, alpha: during(p, 0.6) });
    }
    tag("no TV unit fits", pt(545, 170), -0.1, 0.38, { color: C.red, alpha: during(p, 0.68) });
    tag("no dining chair", pt(555, 275), -0.18, -0.28, { color: C.red, alpha: during(p, 0.76) });
  }

  // Movers and the 218 cm sofa: through the front door on its side, jammed at the bedroom door.
  function route(p, t) {
    const Z = 0.75, oy = bob(t), wide = ramp(p, 0.28, 0.44), narrow = ramp(p, 0.62, 0.76), pt = (x, y) => at(Z, oy, x, y);
    state("move", Z, oy); state("move2", Z, oy, wide); state("move3", Z, oy, narrow, 1 + 0.07 * Math.sin(t * 6) * narrow);
    tag("90 cm door", pt(320, 170), -0.05, 0.44);
    tag("75 cm door", pt(535, 190), 0, 0.5, { alpha: 1 - ramp(p, 0.74, 0.84) });
    tag("75 cm, assumed", pt(535, 190), 0, 0.5, { color: C.muted, alpha: during(p, 0.84) });
    tag("218 cm sofa", pt(220, 262), -0.08, -0.46, { color: C.yellow, alpha: during(p, 0.04, 0.38) });
    tag("in, on its side", pt(300, 295), 0, -0.44, { color: C.green, alpha: during(p, 0.4, 0.7) });
    tag("can't pass", pt(520, 300), -0.05, -0.41, { color: C.red, alpha: during(p, 0.72) });
  }

  // Three bad listings up close, then one parcel for each of the 465. 210 can prove a fit.
  const BAD = [["big1", -0.45, 0.28, 0.9, "two lengths", 0.14, -0.08], ["big2", 0.52, 0.24, 0.62, "coffee machine", 0.4, 0.68], ["big3", 0, -0.46, 0.72, "no label", -0.56, -0.7]];
  function listings(p, t) {
    const sort = ramp(p, 0.56, 0.78), b = bob(t), small = ramp(p, 0.36, 0.52);
    for (let i = 0, good = 0, bad = 0; i < 465; i++) {
      const ok = (i * 97) % 465 < 210, j = ok ? good++ : 210 + bad++, u = soft(clamp(sort * 1.5 - (i % 31) / 62));
      const ax = ((i % 31) - 15) * 0.059, ay = 0.48 - ((i / 31) | 0) * 0.064, bx = ((j % 31) - 15) * 0.059, by = 0.48 - ((j / 31) | 0) * 0.064 - (ok ? 0 : 0.17);
      const mess = 1 - sort, shown = ramp(p, 0.36 + (i / 465) * 0.08, 0.46 + (i / 465) * 0.08);
      if (shown) quad("atrium/box", { x: mix(ax, bx, u), y: mix(ay, by, u) + b - 0.04, w: 0.06 * (1 + Math.sin(i * 12.9) * 0.3 * mess), rz: Math.sin(i * 7.7) * 0.5 * mess, alpha: shown, light: ok ? 1 + 0.25 * sort + 0.08 * Math.sin(t * 1.4 + i * 0.3) : 1 - 0.6 * sort });
    }
    BAD.forEach(([n, x, y, w, str, from, to], i) => {
      const u = i ? ramp(p, i * 0.08, 0.14 + i * 0.08) : 1;
      quad("atrium/" + n, { x: mix(x, 0, small), y: mix(y, 0, small) + b, w: w * mix(1, 0.1, small), alpha: u * (1 - ramp(p, 0.4, 0.54)) });
      tag(str, [x, from + b], 0, to - from, { color: C.yellow, alpha: during(p, 0.02 + i * 0.08, 0.42) });
    });
    tag("465 listings", [0, 0.48 + b], 0, 0.26, { alpha: during(p, 0.46, 0.68) });
    tag("210 can prove a fit", [0, 0.48 + b], 0, 0.26, { color: C.green, alpha: during(p, 0.68) });
    tag("255 flagged", [0, -0.6 + b], 0, -0.12, { color: C.red, alpha: during(p, 0.76) });
  }

  // The auditor and the sourcing agent at the dining table by the wall.
  function argue(p, t) {
    const Z = 1.04, oy = bob(t), sw = ramp(p, 0.54, 0.68), pt = (x, y) => at(Z, oy, x, y);
    state("rule1", Z, oy, 1, 1 + 0.06 * Math.sin(t * 4) * (1 - sw)); state("rule2", Z, oy, sw);
    tag("auditor", pt(425, 320), 0.34, -0.22, { color: "#ff9db0", alpha: during(p, 0.04, 0.34) });
    tag("sourcing agent", pt(348, 318), -0.35, -0.28, { color: C.yellow, alpha: during(p, 0.08, 0.34) });
    tag("85 cm free", pt(520, 282), 0.1, 0.5, { alpha: during(p, 0.14) });
    tag("sofa walkway rule", pt(372, 218), -0.4, 0.35, { color: C.blue, alpha: during(p, 0.36, 0.58) });
    tag("needs 90: fail", pt(420, 215), -0.04, 0.6, { color: C.red, alpha: during(p, 0.24, 0.6) });
    tag("needs 75: pass", pt(420, 215), -0.04, 0.6, { color: C.green, alpha: during(p, 0.6) });
  }

  const need = (...n) => n.map((x) => "atrium/" + x), cuts = need("rsofa", "gsofa", "tround", "tglass", "lamp", "ssofa");
  return [
    { need: need("right"), draw: hero, x: 0.6 },
    { need: [...need("people", "pick"), ...cuts], draw: ask, x: 0.58 },
    { need: [...need("pick", "wrong", "right"), ...cuts], draw: tryout, x: 0.58 },
    { need: need("result"), draw: budget, x: 0.6 },
    { need: need("move", "move2", "move3"), draw: route, x: 0.6 },
    { need: need("box", "big1", "big2", "big3"), draw: listings, x: 0.6 },
    { need: need("rule1", "rule2"), draw: argue, x: 0.6 }];
};
