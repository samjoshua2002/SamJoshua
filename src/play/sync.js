// Keeps an account the same on every device: what is new here goes to the game server, what is new there comes back. Small bundles, a moment after something changed.
import * as store from './store.js';
import * as account from './account.js';
import * as net from './net.js';
let timer = 0, busy = null, again = false, last = 0, on = false; const fans = new Set();
/** Calls back after the numbers on this device changed because of another one. */
export const onNews = f => { fans.add(f); return () => fans.delete(f); };
async function run() {
  const t = await account.token(), who = account.user?.id; if (!t || !who || store.get('owner') !== who) return false; const was = JSON.stringify([store.get('log').length, store.get('days'), store.get('puzzles'), store.get('prefs').look]);
  for (let i = 0; i < 60; i++) { const p = store.parcel(), a = await net.sync(t, p); if (account.user?.id !== who || store.get('owner') !== who) return false; if (!store.unpack(p, a)) break; }
  last = Date.now(); if (was !== JSON.stringify([store.get('log').length, store.get('days'), store.get('puzzles'), store.get('prefs').look])) fans.forEach(f => f()); return true;
}
/** Sends and fetches now. True once the server has everything. */
export function now() { clearTimeout(timer); if (busy) { again = true; return busy; } return busy = run().catch(() => false).finally(() => { busy = null; if (again) { again = false; soon(); } }); }
export function soon() { if (!on || !account.user) return; clearTimeout(timer); timer = setTimeout(now, 1500); }
export function start() {
  if (on || !net.online || !account.offered) return; on = true; store.watch(soon); const changed = u => { if (u && store.get('owner') !== u.id) { store.claim(u.id); fans.forEach(f => f()); now(); } }; account.onChange(changed); if (account.user) { changed(account.user); now(); }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' ? Date.now() - last > 3e4 : timer) now(); }); addEventListener('online', soon);
}
/** Before signing out: the last changes go up, then the games leave this screen. */
export async function leave() { await Promise.race([now(), new Promise(ok => setTimeout(ok, 2500))]); store.leave(); }
