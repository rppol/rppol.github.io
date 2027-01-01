import { FW, mix, ramp, soft } from "/film.js";


export default ({ view, quad, frame, bob }) => {
  function chip(p, t) { quad("chip", { w: 2.126, y: bob(t), rz: mix(0, -0.06, soft(p)), light: 1 + 0.08 * Math.sin(t * 0.7) }); }
  // The model sinks into the chip and lights it up.
  function load(p, t) {
    const into = ramp(p, 0.3, 0.56), b = bob(t);
    quad("chip", { w: 2.126 * 0.84, y: -0.42 + b, alpha: ramp(p, 0.14, 0.3), light: 0.45 + into * 0.85 });
    frame("cybertron/model", { black: 1, w: FW * mix(0.92, 0.3, into), y: mix(mix(0, 0.36, ramp(p, 0.12, 0.3)), -0.3, into) + b, alpha: 1 - ramp(into, 0.7, 1) });
  }
  // Seven windows. All are busy, so the eighth visitor leaves at once; then the seven leave with their answers.
  function hall(p, t) { const o = { w: FW * 0.92, y: bob(t) }; frame("cybertron/hall-a", o); frame("cybertron/hall-b", { ...o, alpha: ramp(p, 0.3, 0.42) }); frame("cybertron/hall-c", { ...o, alpha: ramp(p, 0.8, 0.9) }); }
  function bits(p, t) { const thin = ramp(p, 0.12, 0.34), b = bob(t); frame("cybertron/f32", { w: FW, y: b, alpha: 1 - thin }); frame("cybertron/f16", { w: FW, y: b, alpha: thin, light: 1 + 0.15 * ramp(p, 0.3, 0.45) }); }
  function nan(p, t) { const heal = ramp(p, 0.5, 0.62); frame("cybertron/nan", { w: FW * mix(0.86, 1, soft(p)), y: bob(t), light: 1 - 0.55 * heal, tint: [0.7, 0.85, 1, heal] }); }
  return [
    { need: ["chip"], draw: chip, x: 0.6 }, { need: ["chip", "cybertron/model"], draw: load, x: 0.6 }, { need: ["cybertron/hall-a", "cybertron/hall-b", "cybertron/hall-c"], draw: hall, x: 0.62 },
    { need: ["cybertron/f32", "cybertron/f16"], draw: bits, x: 0.6 }, { need: ["cybertron/nan"], draw: nan, x: 0.6 }];
};
