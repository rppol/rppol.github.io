// Labels and cards for the screens in the film. All sizes are in pixels of the screen.
export const C = { bg: "#0d1017", panel: "#161a23", line: "#2a2f3b", text: "#f2f4f8", muted: "#98a0b0", blue: "#6bb8f2", green: "#7ed492", red: "#ff8a75", yellow: "#ffc247", copper: "#e9a878" };
const SANS = "Archivo, system-ui, sans-serif", MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
export const font = (g, px, weight = 500, mono = false) => { g.font = `${weight} ${px}px ${mono ? MONO : SANS}`; g.textBaseline = "alphabetic"; };
export const box = (g, x, y, w, h, r, fill, stroke, lw = 2) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
export function text(g, t, x, y, color = C.text, align = "left") { g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); g.textAlign = "left"; }
// One request, answer, event or row.
export function card(g, w, h, title, body, tone = C.blue, px = h * 0.2) { box(g, 2, 2, w - 4, h - 4, h * 0.16, C.panel, C.line, 3); font(g, px, 650); text(g, title, h * 0.2, body ? h * 0.42 : h / 2 + px * 0.35, tone); if (body) { font(g, px, 450); text(g, body, h * 0.2, h * 0.75); } }
