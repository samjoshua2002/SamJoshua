// The grey that stands for a colour in the black and white theme: its brightness, with the middle pulled apart so that text and ground stay well separated.
const CURVE = [[0, 6], [40, 14], [60, 30], [100, 78], [125, 122], [150, 160], [172, 224], [205, 238], [230, 247], [255, 255]];
export function tone(r, g, b) { const y = .299 * r + .587 * g + .114 * b; for (let i = 1; i < CURVE.length; i++) { const [a, c] = CURVE[i - 1], [d, e] = CURVE[i]; if (y <= d) return Math.round(c + (e - c) * (y - a) / (d - a)); } return 255; }
