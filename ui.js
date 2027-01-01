// Labels and cards for the screens in the film. All sizes are in pixels of the screen.
export const C = { bg: "#0d1017", panel: "#161a23", line: "#2a2f3b", text: "#f2f4f8", muted: "#98a0b0", blue: "#6bb8f2", green: "#7ed492", red: "#ff8a75", yellow: "#ffc247", copper: "#e9a878" };
const SANS = "Archivo, system-ui, sans-serif", MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
export const font = (g, px, weight = 500, mono = false) => { g.font = `${weight} ${px}px ${mono ? MONO : SANS}`; g.textBaseline = "alphabetic"; };
export const box = (g, x, y, w, h, r, fill, stroke, lw = 2) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
export function text(g, t, x, y, color = C.text, align = "left") { g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); g.textAlign = "left"; }
// One request, answer, event or row.
export function card(g, w, h, title, body, tone = C.blue, px = h * 0.2) { box(g, 2, 2, w - 4, h - 4, h * 0.16, C.panel, C.line, 3); font(g, px, 650); text(g, title, h * 0.2, body ? h * 0.42 : h / 2 + px * 0.35, tone); if (body) { font(g, px, 450); text(g, body, h * 0.2, h * 0.75); } }

// A label with a line to the part it names: (x, y) is the part, (dx, dy) the way from there to the label. It grows out of its part with alpha, and it stays on the screen.
export const tagger = ({ view, quad, screen }) => (words, [x, y], dx, dy, { color = C.text, alpha = 1 } = {}) => {
  if (alpha < 0.01) return;
  const k = view.asp < 1.15 ? 1.7 : 1, name = "tag " + words + color; let w = pens[words];
  if (!w) { pen ??= new OffscreenCanvas(8, 8).getContext("2d"); font(pen, 44, 600); w = pens[words] = Math.ceil(pen.measureText(words).width) + 64; }
  screen(name, w, 84, 1, (g) => { box(g, 3, 3, w - 6, 78, 39, "#0d1017", color === C.text ? "#4a5263" : color, 3); font(g, 44, 600); text(g, words, w / 2, 57, color, "center"); });
  const room = view.asp / view.fit - w * 0.00046 * k - 0.03, X = Math.min(room - view.ox, Math.max(-room - view.ox, x + dx * alpha)), Y = y + dy * alpha, far = Math.hypot(X - x, Y - y), tint = color === C.text ? [0.72, 0.77, 0.86, 1] : [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255).concat(1);
  if (far > 0.01) quad(null, { x: (x + X) / 2, y: (y + Y) / 2, w: far, h: 0.0055 * k, rz: Math.atan2(Y - y, X - x), tint, alpha: alpha * 0.8 });
  quad(null, { x, y, w: 0.022 * k, h: 0.022 * k, round: 0.011 * k, tint, alpha }); quad(name, { x: X, y: Y, w: w * 0.00092 * k, alpha });
};
const pens = {}; let pen;
