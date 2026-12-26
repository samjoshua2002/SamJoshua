// The characters' words on the website itself, as small Vercel functions (see /api). Needs AZURE_OPENAI_ENDPOINT, _API_KEY and _DEPLOYMENT in the project's settings; the key never leaves the server.
import { answer, azure } from './coach.mjs';
const write = azure(process.env), said = new Map(), seen = new Map(), HOUR = 36e5; let day = 0, count = 0;
/** At most 90 answers an hour for one address and 3000 a day in all, counted by each copy of the function. */
function allow(ip) { const now = Date.now(); if (now - day > 24 * HOUR) { day = now; count = 0; } if (seen.size > 5000) seen.clear(); const l = (seen.get(ip) ?? []).filter(t => now - t < HOUR); if (l.length >= 90 || count >= 3000) return false; l.push(now); seen.set(ip, l); count++; return true; }
export const handler = path => async request => {
  const say = (status, d) => Response.json(d, { status, headers: { 'cache-control': 'no-store' } }), from = request.headers.get('origin'); let same = false; try { same = new URL(from).host === (request.headers.get('x-forwarded-host') ?? request.headers.get('host')); } catch {} if (!same) return say(403, { error: 'bad' });
  const text = await request.text(); if (text.length > 9000) return say(413, { error: 'bad' }); let d; try { d = JSON.parse(text); } catch { return say(400, { error: 'bad' }); }
  return say(...await answer(path, d, { write, said, allow: () => allow((request.headers.get('x-real-ip') ?? '').trim()) }));
};
