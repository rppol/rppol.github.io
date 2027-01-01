import { FW, clamp, mix, out, ramp, soft, span } from "/film.js";
import { C, box, font, text } from "/ui.js";

export default ({ quad, frame, screen, bob }) => {
  // A short word on a dark pill, placed beside the thing it names.
  function label(str, x, y, color = C.text, alpha = 1) {
    if (alpha <= 0.01) return;
    const w = Math.round(str.length * 29 + 60), name = screen("atr " + str + color, w, 92, "k", (g) => { box(g, 2, 2, w - 4, 88, 44, C.panel, C.line, 3); font(g, 52, 600); text(g, str, w / 2, 64, color, "center"); });
    quad(name, { x, y, w: w / 650, alpha });
  }
  // A place in a picture drawn at zoom Z and height oy, given in the pixels of an 800 x 450 copy of it.
  const at = (Z, oy, px, py) => [(px / 800 - 0.5) * FW * Z, (0.5 - py / 450) * 2 * Z + oy];
  const state = (name, Z, oy, alpha = 1, light = 1) => { if (alpha > 0.003) frame("atrium/" + name, { w: FW * Z, y: oy, alpha, light }); };
  const tag = (str, Z, oy, px, py, color, alpha) => label(str, ...at(Z, oy, px, py), color, alpha);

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

  function hero(p, t) { state("right", mix(1.05, 1, soft(p)), bob(t)); }

  function ask(p, t) {
    const Z = ROOM, oy = low(t), come = ramp(p, 0.5, 0.62), cold = ramp(p, 0.84, 0.94);
    state("people", Z, oy); state("pick", Z, oy, come);
    const before = 1 - ramp(p, 0.46, 0.52);
    tag("warm, 8,000 SAR", Z, oy, 400, 165, C.yellow, ramp(p, 0.08, 0.16) * before);
    tag("seating only?", Z, oy, 300, 330, C.blue, ramp(p, 0.24, 0.32) * before);
    tag("no, everything", Z, oy, 500, 360, C.yellow, ramp(p, 0.34, 0.42) * before);
    Object.keys(OPTIONS).forEach((name, i) => {
      const u = out(span(p, 0.56 + i * 0.03, 0.68 + i * 0.03)), [x, y, w] = OPTIONS[name], no = name === "tglass" ? cold : 0;
      if (u) quad("atrium/" + name, { x: x * mix(1.8, 1, u), y: y + (1 - u) * 0.5 + sway(name, t) - no * 0.16, w, alpha: u * (1 - 0.35 * no), light: 1 - 0.65 * no });
    });
    const who = ramp(p, 0.62, 0.68) * (1 - ramp(p, 0.76, 0.8)), price = ramp(p, 0.8, 0.86);
    tag("intake", Z, oy, 300, 315, "#6fe0df", who); tag("sourcing", Z, oy, 400, 172, C.yellow, who); tag("layout", Z, oy, 505, 315, "#c7a1ff", who);
    label("990 SAR", -0.46, 0.43, C.text, price); label("1,883 SAR", 0.68, 0.31, C.text, price);
    label("not warm", 0.14, 0.72, C.red, cold);
  }

  // Wrong sofa in front of the door: red, and back. Then the pieces that belong together: green.
  function tryout(p, t) {
    const Z = ROOM, oy = low(t), red = ramp(p, 0.24, 0.31) * (1 - ramp(p, 0.44, 0.5)), green = ramp(p, 0.72, 0.82);
    state("pick", Z, oy); state("wrong", Z, oy, red, 1 + 0.08 * Math.sin(t * 5) * red); state("right", Z, oy, green);
    const bad = at(Z, oy, 300, 252), go = span(p, 0.08, 0.28), back = span(p, 0.46, 0.6), take = span(p, 0.6, 0.74), rest = 1 - ramp(p, 0.72, 0.8);
    option("lamp", t, 0, null, rest); option("ssofa", t, 0, null, rest);
    option("rsofa", t, go * (1 - back), bad, (1 - ramp(red, 0.3, 1)) * rest);
    option("gsofa", t, take, at(Z, oy, 345, 232), rest); option("tround", t, span(p, 0.63, 0.76), at(Z, oy, 392, 258), rest);
    tag("blocks the door", Z, oy, 265, 150, C.red, red);
    tag("goes back", Z, oy, 250, 330, C.muted, ramp(p, 0.46, 0.52) * (1 - ramp(p, 0.6, 0.66)));
    tag("fits", Z, oy, 340, 160, C.green, ramp(p, 0.8, 0.86));
    tag("walkway free", Z, oy, 525, 310, C.green, ramp(p, 0.84, 0.9));
  }

  // The room that comes out, with what each piece costs.
  function budget(p, t) {
    const Z = 1.02, oy = bob(t) - 0.04, beat2 = ramp(p, 0.52, 0.62);
    state("result", Z, oy, 1, 1 + 0.05 * Math.sin(t * 1.3));
    [["sofa 990", 350, 195], ["lamp 150", 425, 128], ["coffee table 799", 352, 322], ["dining 540", 545, 318]].forEach(([s, x, y], i) => {
      tag(s, Z, oy, x, y, C.text, ramp(p, 0.16 + i * 0.07, 0.22 + i * 0.07) * (1 - beat2));
    });
    if (beat2) {
      const spent = mix(0, 2479 / 8000, ramp(p, 0.6, 0.78)), y = -0.86 + oy;
      quad(null, { x: 0, y, w: 1.5, h: 0.07, round: 0.035, tint: [0.16, 0.18, 0.23, 1], alpha: beat2 });
      if (spent > 0.01) quad(null, { x: -0.75 + spent * 0.75, y, w: spent * 1.5, h: 0.07, round: 0.035, tint: [0.49, 0.83, 0.57, 1], alpha: beat2 });
      label("2,479 of 8,000 SAR", 0, y + 0.14, C.green, ramp(p, 0.64, 0.72));
      tag("no TV unit fits", Z, oy, 520, 150, C.red, ramp(p, 0.74, 0.8)); tag("no dining chair", Z, oy, 515, 318, C.red, ramp(p, 0.8, 0.86));
    }
  }

  // Movers and the 218 cm sofa: through the front door on its side, jammed at the bedroom door.
  function route(p, t) {
    const Z = 0.75, oy = bob(t), wide = ramp(p, 0.28, 0.44), narrow = ramp(p, 0.62, 0.76);
    state("move", Z, oy); state("move2", Z, oy, wide); state("move3", Z, oy, narrow, 1 + 0.07 * Math.sin(t * 6) * narrow);
    tag("218 cm sofa", Z, oy, 225, 340, C.yellow, ramp(p, 0.08, 0.16) * (1 - ramp(p, 0.28, 0.34)));
    tag("90 cm door", Z, oy, 320, 132, wide > 0.5 && narrow < 0.5 ? C.green : C.text, 1);
    tag("75 cm door", Z, oy, 535, 155, narrow > 0.5 ? C.red : C.text, 1);
    tag("in, on its side", Z, oy, 300, 355, C.green, ramp(p, 0.42, 0.48) * (1 - narrow));
    tag("can't pass", Z, oy, 525, 372, C.red, ramp(p, 0.76, 0.82));
  }

  // Three bad listings up close, then one parcel for each of the 465. 210 can prove a fit.
  const BAD = [["big1", -0.45, 0.28, 0.9, "two lengths", -0.04], ["big2", 0.52, 0.24, 0.62, "coffee machine", 0.66], ["big3", 0, -0.46, 0.72, "no label", -0.76]];
  function listings(p, t) {
    const sort = ramp(p, 0.56, 0.78), b = bob(t), small = ramp(p, 0.38, 0.5);
    for (let i = 0, good = 0, bad = 0; i < 465; i++) {
      const ok = (i * 97) % 465 < 210, j = ok ? good++ : 210 + bad++, u = soft(clamp(sort * 1.5 - (i % 31) / 62));
      const ax = ((i % 31) - 15) * 0.059, ay = 0.48 - ((i / 31) | 0) * 0.064, bx = ((j % 31) - 15) * 0.059, by = 0.48 - ((j / 31) | 0) * 0.064 - (ok ? 0 : 0.17);
      const mess = 1 - sort, shown = ramp(p, 0.39 + (i / 465) * 0.08, 0.43 + (i / 465) * 0.08);
      if (shown) quad("atrium/box", { x: mix(ax, bx, u), y: mix(ay, by, u) + b - 0.04, w: 0.06 * (1 + Math.sin(i * 12.9) * 0.3 * mess), rz: Math.sin(i * 7.7) * 0.5 * mess, alpha: shown, light: ok ? 1 + 0.25 * sort + 0.08 * Math.sin(t * 1.4 + i * 0.3) : 1 - 0.6 * sort });
    }
    BAD.forEach(([n, x, y, w, str, ly], i) => {
      const u = i ? ramp(p, 0.04 + i * 0.09, 0.12 + i * 0.09) : 1;
      quad("atrium/" + n, { x: mix(x, 0, small), y: mix(y, 0, small) + b, w: w * mix(1, 0.1, small), alpha: u * (1 - ramp(p, 0.44, 0.52)) });
      label(str, x, ly + b, C.yellow, u * (1 - ramp(p, 0.36, 0.42)));
    });
    label("465 listings", 0, 0.74 + b, C.text, ramp(p, 0.46, 0.52) * (1 - ramp(p, 0.6, 0.66)));
    label("210 can prove a fit", 0, 0.74 + b, C.green, ramp(p, 0.7, 0.78));
    label("255 flagged", 0, -0.84 + b, C.red, ramp(p, 0.76, 0.84));
  }

  // The auditor and the sourcing agent at the dining table by the wall.
  function argue(p, t) {
    const Z = 1.04, oy = bob(t), sw = ramp(p, 0.54, 0.68);
    state("rule1", Z, oy, 1, 1 + 0.06 * Math.sin(t * 4) * (1 - sw)); state("rule2", Z, oy, sw);
    tag("auditor", Z, oy, 440, 360, "#ff9db0", ramp(p, 0.06, 0.14)); tag("sourcing agent", Z, oy, 300, 360, C.yellow, ramp(p, 0.06, 0.14));
    tag("85 cm free", Z, oy, 530, 315, C.text, ramp(p, 0.14, 0.22));
    tag("needs 90: fail", Z, oy, 400, 112, C.red, ramp(p, 0.26, 0.34) * (1 - sw));
    tag("needs 75: pass", Z, oy, 400, 112, C.green, ramp(sw, 0.4, 1));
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
