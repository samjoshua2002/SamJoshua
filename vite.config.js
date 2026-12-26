import { tone } from './src/tone.js';
/** Lets every colour in our stylesheets change with the theme. `#23140a` becomes `var(--c23140a, #23140a)`, and the grey for it is defined only in the black and white theme, so the original look is untouched. */
const greys = () => ({
  name: 'greys', enforce: 'pre', transform(code, id) {
    if (!/\/src\/.*\.css$/.test(id.split('?')[0]) || /mono\.css|privacy\.css/.test(id)) return; const seen = new Map();
    const swap = (was, r, g, b, a) => { const t = tone(r, g, b), n = `--c${was.replace(/[^\w]+/g, '_').replace('_', '')}`; seen.set(n, a === undefined ? `rgb(${t} ${t} ${t})` : `rgb(${t} ${t} ${t} / ${a})`); return `var(${n}, ${was})`; };
    const out = code.replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b(?![-\w])/gi, (m, h) => { const x = h.length === 3 ? [...h].map(c => c + c).join('') : h; return swap(m, ...[0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16))); })
      .replace(/rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([.\d]+)\)/g, (m, r, g, b, a) => swap(m, +r, +g, +b, a));
    return { code: `${out}\n[data-theme=mono] { ${[...seen].map(([n, v]) => `${n}: ${v};`).join(' ')} }`, map: null };
  },
});
/** Keeps every hover style to devices that can hover. On a touch screen it would stay on after the tap. */
const hovers = { postcssPlugin: 'hovers', Rule(rule, { AtRule }) {
  if (!rule.selector.includes(':hover') || rule.parent.params === '(hover: hover)') return; const all = rule.selectors, hover = all.filter(s => s.includes(':hover')), rest = all.filter(s => !s.includes(':hover'));
  const at = new AtRule({ name: 'media', params: '(hover: hover)' }); at.append(rule.clone({ selectors: hover })); rule.after(at); if (rest.length) rule.selectors = rest; else rule.remove();
} };
export default { build: { rolldownOptions: { input: ['index.html', 'privacy/index.html'] } }, plugins: [greys()], css: { postcss: { plugins: [hovers] } } };
