// How the site feels under a finger: small vibrations where the phone allows them, holding a button down, and soft changes on screen.
const FEEL = { tap: 5, pick: 8, move: 12, take: [16, 26, 22], check: [14, 40, 14], wrong: [26, 46, 26], end: [18, 60, 18, 60, 46] }, still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let quiet = () => false;
/** Android phones vibrate. iPhones do not offer it to websites, and there nothing happens. */
export const buzz = kind => { if (!quiet() && globalThis.matchMedia?.('(pointer: coarse)').matches) navigator.vibrate?.(FEEL[kind] ?? 6); };
export const hush = f => { quiet = f; };
/** Repeats what a button does for as long as it is held. `pick` gives the action for the thing pressed, or nothing. */
export function hold(el, pick) {
  let timer = 0, ran = false; const stop = () => { clearTimeout(timer); timer = 0; setTimeout(() => { ran = false; }); };
  el.addEventListener('pointerdown', e => { const act = !e.button && pick(e.target); if (!act) return; stop(); const go = () => { ran = true; if (act() === false) return stop(); buzz('tap'); timer = setTimeout(go, 110); }; timer = setTimeout(go, 380); });
  addEventListener('pointerup', stop); addEventListener('pointercancel', stop); el.addEventListener('click', e => { if (ran) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  return () => { stop(); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); };
}
/** Lets something new arrive softly instead of appearing. */
export const soft = (el, x = 0, y = 10) => { if (!still) el?.animate([{ opacity: 0, transform: `translate(${x}px,${y}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
// Safari only shows a button as pressed when the page listens for touches.
globalThis.document?.addEventListener('touchstart', () => {}, { passive: true });
