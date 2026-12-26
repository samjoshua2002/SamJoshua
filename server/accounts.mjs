// What the game server may do to an account: move it to another Google address, or delete it.
// Moving: The person proves the new address by signing in to it: Keycloak then holds that link under "google-move", and only after that does it replace the old one here. If anything stops half way, the old address still works.
/** move(id) makes the newest proven Google address the account's own. It answers 'moved', 'same' or 'taken'. remove(id) deletes the account; one that is already gone counts as deleted. */
export function accounts({ signIn, secret, id: client = 'chess-server' }) {
  if (!signIn || !secret) return null; const at = signIn.replace('/realms/', '/admin/realms/'), stop = () => AbortSignal.timeout(8000); let pass = null, ends = 0;
  const key = async () => { if (pass && Date.now() < ends) return pass; const r = await fetch(signIn + '/protocol/openid-connect/token', { method: 'POST', signal: stop(), body: new URLSearchParams({ grant_type: 'client_credentials', client_id: client, client_secret: secret }) }); if (!r.ok) throw new Error(`The sign-in service refused the server (${r.status}).`); const d = await r.json(); ends = Date.now() + (d.expires_in - 20) * 1000; return pass = d.access_token; };
  const call = async (method, path, body) => { const r = await fetch(at + path, { method, signal: stop(), headers: { authorization: 'Bearer ' + await key(), ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }) }); if (!r.ok) throw Object.assign(new Error(`${method} on an account did not work (${r.status}).`), { status: r.status }); return r.headers.get('content-type')?.includes('json') ? r.json() : null; };
  const one = async id => {
    const user = '/users/' + encodeURIComponent(id), link = user + '/federated-identity/', links = await call('GET', user + '/federated-identity'), next = links.find(l => l.identityProvider === 'google-move'), old = links.find(l => l.identityProvider === 'google'); if (!next) return 'same';
    const mail = next.userName?.includes('@') ? next.userName.toLowerCase() : null, others = [...await call('GET', '/users?' + new URLSearchParams({ idpAlias: 'google', idpUserId: next.userId })), ...(mail ? await call('GET', '/users?' + new URLSearchParams({ email: mail, exact: 'true' })) : [])].filter(u => u.id !== id);
    if (others.length || !mail) { await call('DELETE', link + 'google-move'); return 'taken'; }
    const add = l => call('POST', link + 'google', { identityProvider: 'google', userId: l.userId, userName: l.userName });
    if (old?.userId !== next.userId) { if (old) await call('DELETE', link + 'google'); try { await add(next); } catch (e) { if (old) await add(old); throw e; } }
    const full = await call('GET', user); if (full.email !== mail) await call('PUT', user, { ...full, email: mail, emailVerified: true }); await call('DELETE', link + 'google-move'); return old?.userId === next.userId ? 'same' : 'moved';
  };
  const busy = new Map(), move = id => { if (!busy.has(id)) busy.set(id, one(id).finally(() => busy.delete(id))); return busy.get(id); };
  const remove = async id => { await busy.get(id)?.catch(() => {}); await call('DELETE', '/users/' + encodeURIComponent(id)).catch(e => { if (e.status !== 404) throw e; }); };
  return { move, remove };
}
