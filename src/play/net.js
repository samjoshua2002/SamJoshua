// The line to the small server that referees friend games. Without a server address the site simply does not offer them.
export const SERVER = (import.meta.env.VITE_PLAY_SERVER ?? (import.meta.env.DEV ? 'http://localhost:5190' : '')).replace(/\/$/, ''), online = !!SERVER;
const WHY = { full: 'Someone else is already playing this game.', gone: 'That game is not there any more.', busy: 'Too many games at once. Try again in a minute.', bad: 'The server did not understand that.', kept: 'Your account could not be deleted just now. Nothing has changed. Try again in a minute.' };
async function call(path, { method = 'GET', body, token, at = SERVER, ms = 9000 } = {}) {
  const stop = AbortSignal.timeout(ms); let r; try { r = await fetch(at + path, { method, signal: stop, headers: { ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: 'Bearer ' + token }) }, ...(body && { body: JSON.stringify(body) }) }); } catch { throw new Error('The game server cannot be reached right now.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(WHY[d.error] ?? 'The game server had a problem.'), { code: d.error }); return d;
}
export const create = (game, token) => call('/games', { method: 'POST', body: game, token });
export const peek = id => call('/games/' + encodeURIComponent(id));
export const profile = token => call('/me', { token });
/** What the coach says about a move. The server writes it with Azure; if it cannot, the caller has a sentence of its own. */
let mute = false; const AI = import.meta.env.PROD ? '/api' : SERVER, words = async (path, body) => { if (!AI || mute) throw new Error('No server.'); try { return await call(path, { method: 'POST', body, at: AI, ms: 12e3 }); } catch (e) { if (e.code === 'gone') mute = true; throw e; } };
export const coach = body => words('/coach', body);
/** What a character answers when you type to them. */
export const ask = body => words('/ask', body);
/** After Google has confirmed another address: makes it the account's own. */
export const settle = token => call('/me/email', { method: 'POST', body: {}, token, ms: 15e3 });
/** Deletes the account and everything the servers keep about it. */
export const erase = token => call('/me', { method: 'DELETE', token, ms: 20e3 });
export const sync = (token, bundle) => call('/me/all', { method: 'POST', body: bundle, token, ms: 15e3 });
/** Joins a game and stays joined: if the line drops it calls again, and the server sends how things stand. */
export function connect({ id, key, name, look, token }, on) {
  let ws = null, tries = 0, over = false, timer = 0, beat = 0; const queue = [];
  const dial = async () => {
    const t = await token?.(); if (over) return; ws = new WebSocket(SERVER.replace(/^http/, 'ws') + '/play');
    ws.onopen = () => { ws.send(JSON.stringify({ t: 'join', id, key, name, look, token: t ?? undefined })); clearInterval(beat); beat = setInterval(() => ws.readyState === 1 && ws.send('{"t":"ping"}'), 20e3); };
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'state') { tries = 0; key = m.key ?? key; while (queue.length) ws.send(queue.shift()); } if (m.t === 'no') { over = true; ws.close(); on({ t: 'no', text: WHY[m.why] ?? WHY.bad }); return; } on(m); };
    ws.onclose = () => { clearInterval(beat); if (over) return; on({ t: 'lost' }); timer = setTimeout(dial, Math.min(8000, 400 * 2 ** tries++)); };
  };
  dial(); const back = () => { if (!over && ws?.readyState === 3) { clearTimeout(timer); dial(); } }; addEventListener('online', back);
  return { id, send(t, d = {}) { const s = JSON.stringify({ t, ...d }); if (ws?.readyState === 1) ws.send(s); else if (t !== 'move' && t !== 'flag') queue.push(s); }, close() { over = true; clearTimeout(timer); clearInterval(beat); removeEventListener('online', back); ws?.close(); } };
}
/** Stands in the hall, where open games and friends are. `who()` gives the name and pass to enter with. The server sends the whole picture each time something changes. */
export function enter(who, on) {
  let ws = null, tries = 0, over = false, timer = 0, beat = 0; const say = async () => { const { name, look, token } = await who(); if (ws?.readyState === 1) ws.send(JSON.stringify({ t: 'lobby', name, look, token: token ?? undefined })); };
  const dial = () => { if (over) return; ws = new WebSocket(SERVER.replace(/^http/, 'ws') + '/play'); ws.onopen = () => { say(); clearInterval(beat); beat = setInterval(() => ws.readyState === 1 && ws.send('{"t":"ping"}'), 20e3); }; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'hall') tries = 0; if (m.t !== 'pong') on(m); }; ws.onclose = () => { clearInterval(beat); if (over) return; on({ t: 'lost' }); timer = setTimeout(dial, Math.min(20e3, 900 * 2 ** tries++)); }; };
  dial(); const back = () => { if (!over && ws?.readyState === 3) { clearTimeout(timer); dial(); } }; addEventListener('online', back);
  return { again: say, send(t, d = {}) { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify({ t, ...d })); return true; }, close() { over = true; clearTimeout(timer); clearInterval(beat); removeEventListener('online', back); ws?.close(); } };
}
