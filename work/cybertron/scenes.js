import { FW, mix, ramp, soft } from "/film.js";
import { C, tagger } from "/ui.js";

export default (kit) => {
  const { quad, frame, bob } = kit, tag = tagger(kit);
  const during = (p, a, b = 9) => ramp(p, a, a + 0.1) * (1 - ramp(p, b - 0.1, b));
  // A place (u, v from the top left) in a picture that is drawn s frames wide at height y.
  const at = (u, v, s = 1, y = 0) => [(u - 0.5) * FW * s, (0.5 - v) * 2 * s + y];

  function chip(p, t) {
    const turn = mix(0, -0.06, soft(p)), b = bob(t);
    quad("chip", { w: 2.126, y: b, rz: turn, light: 1 + 0.08 * Math.sin(t * 0.7) });
    tag("CPU server", [0.93 * Math.cos(turn) + 0.27 * Math.sin(turn), 0.93 * Math.sin(turn) - 0.27 * Math.cos(turn) + b], -0.33, -0.39, { color: C.blue });
  }
  // The model sinks into the chip and lights it up.
  function load(p, t) {
    const into = ramp(p, 0.3, 0.56), b = bob(t), s = mix(0.92, 0.3, into), y = mix(mix(0, 0.36, ramp(p, 0.12, 0.3)), -0.3, into) + b;
    quad("chip", { w: 2.126 * 0.84, y: -0.42 + b, alpha: ramp(p, 0.14, 0.3), light: 0.45 + into * 0.85 });
    frame("cybertron/model", { black: 1, w: FW * s, y, alpha: 1 - ramp(p, 0.42, 0.56) });
    tag("model weights", at(0.31, 0.3, s, y), -0.02, 0.06, { alpha: during(p, 0.12, 0.44) });
    tag("compiled for CPU", [0.62, -0.56 + b], -0.1, -0.14, { color: C.blue, alpha: during(p, 0.3, 0.52) });
    tag("checked at startup", [-0.46, -0.28 + b], -0.05, 0.5, { color: C.green, alpha: during(p, 0.55) });
    tag("misfit: no start", [0.5, -0.3 + b], 0.02, 0.48, { color: C.red, alpha: during(p, 0.66) });
  }
  // Seven windows. All are busy, so the eighth visitor leaves at once; then the seven leave with their answers.
  function hall(p, t) {
    const b = bob(t), o = { w: FW * 0.92, y: b }, s = (u, v) => at(u, v, 0.92, b);
    frame("cybertron/hall-a", o); frame("cybertron/hall-b", { ...o, alpha: ramp(p, 0.3, 0.46) }); frame("cybertron/hall-c", { ...o, alpha: ramp(p, 0.78, 0.94) });
    tag("7 windows", s(0.5, 0.34), 0.05, 0.4, { color: C.blue, alpha: during(p, 0.04, 0.5) });
    tag("one request each", s(0.62, 0.53), 0.12, -0.6, { alpha: during(p, 0.34, 0.54) });
    tag("all 7 busy", s(0.5, 0.34), 0.05, 0.4, { color: C.yellow, alpha: during(p, 0.5, 0.84) });
    tag("429 at once", s(0.355, 0.67), -0.18, -0.36, { color: C.red, alpha: during(p, 0.56, 0.86) });
    tag("retry in 1 second", s(0.4, 0.68), 0.62, -0.37, { alpha: during(p, 0.66, 0.86) });
    tag("answered, and out", s(0.36, 0.67), -0.08, -0.37, { color: C.green, alpha: during(p, 0.86) });
  }
  function bits(p, t) {
    const thin = ramp(p, 0.12, 0.34), b = bob(t);
    frame("cybertron/f32", { w: FW, y: b, alpha: 1 - thin }); frame("cybertron/f16", { w: FW, y: b, alpha: thin, light: 1 + 0.15 * ramp(p, 0.3, 0.46) });
    const top = (u) => at(u, mix(0.25, 0.37, thin), 1, b), left = top(0.4), right = top(0.6);
    tag("FP32: 86 a second", left, -0.12, 0.72 - left[1] + b, { alpha: during(p, 0, 0.24) });
    tag("FP16: 163 a second", left, -0.12, 0.72 - left[1] + b, { color: C.green, alpha: during(p, 0.24, 0.52) });
    tag("390 MB less memory", at(0.64, 0.73, 1, b), -0.04, -0.23, { color: C.blue, alpha: during(p, 0.32, 0.52) });
    tag("INT8 weights: no faster", left, -0.06, 0.72 - left[1] + b, { color: C.yellow, alpha: during(p, 0.54) });
    tag("16-bit math did it", right, 0.16, -0.72 - right[1] + b, { color: C.green, alpha: during(p, 0.68) });
  }
  function nan(p, t) {
    const heal = ramp(p, 0.48, 0.64), b = bob(t), s = mix(0.86, 1, soft(p));
    frame("cybertron/nan", { w: FW * s, y: b, light: 1 - 0.55 * heal, tint: [0.7, 0.85, 1, heal] });
    const crack = at(0.49, 0.49, s, b);
    tag("NaN under load", crack, -0.52, 0.62, { color: C.red, alpha: during(p, 0.08, 0.52) });
    tag("INT8 with 16-bit math", at(0.4, 0.68, s, b), -0.14, -0.3, { color: C.yellow, alpha: during(p, 0.18, 0.52) });
    tag("INT8 at 32 bits", crack, -0.52, 0.62, { color: C.green, alpha: during(p, 0.56) });
    tag("memory growth tested", at(0.65, 0.68, s, b), -0.08, -0.35, { color: C.blue, alpha: during(p, 0.68) });
  }
  return [
    { need: ["chip"], draw: chip, x: 0.6 }, { need: ["chip", "cybertron/model"], draw: load, x: 0.6 }, { need: ["cybertron/hall-a", "cybertron/hall-b", "cybertron/hall-c"], draw: hall, x: 0.62 },
    { need: ["cybertron/f32", "cybertron/f16"], draw: bits, x: 0.6 }, { need: ["cybertron/nan"], draw: nan, x: 0.6 }];
};
