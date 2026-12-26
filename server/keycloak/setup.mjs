// What a running sign-in service needs beyond chess-realm.json, which is only read when the realm is first made. Everything here can be run again without harm.
import { readFileSync } from 'node:fs';
const wanted = JSON.parse(readFileSync(new URL('./chess-realm.json', import.meta.url), 'utf8'));

/** Signs in as the admin and returns call(method, path, body) for one realm. */
export async function admin({ url, realm, username, password }) {
  const base = url.replace(/\/$/, ''), r = await fetch(base + '/realms/master/protocol/openid-connect/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'password', client_id: 'admin-cli', username, password }) }); if (!r.ok) throw new Error(`The admin sign-in was refused (${r.status}).`);
  const headers = { authorization: 'Bearer ' + (await r.json()).access_token, 'content-type': 'application/json' };
  return async (method, path, body) => { const x = await fetch(`${base}/admin/realms/${realm}${path}`, { method, headers, body: body && JSON.stringify(body) }); if (x.status === 404 && method === 'GET') return null; if (!x.ok) throw new Error(`${method} ${path} did not work (${x.status}): ${await x.text()}`); return x.headers.get('content-type')?.includes('json') ? x.json() : null; };
}
/** The fields of an account, and what the website is told about it. */
export async function fields(call) {
  await call('PUT', '/users/profile', JSON.parse(wanted.components['org.keycloak.userprofile.UserProfileProvider'][0].config['kc.user.profile.config'][0]));
  const site = wanted.clients[0], [client] = await call('GET', '/clients?clientId=' + site.clientId), has = await call('GET', `/clients/${client.id}/protocol-mappers/models`);
  for (const m of site.protocolMappers) { const old = has.find(x => x.name === m.name); await (old ? call('PUT', `/clients/${client.id}/protocol-mappers/models/${old.id}`, { ...m, id: old.id }) : call('POST', `/clients/${client.id}/protocol-mappers/models`, m)); }
}
/** Google: everyone picks a profile name and a username the first time. The email always comes from Google, and follows it when the account moves to another Google address. */
export async function google(call, provider) {
  const put = async p => { const at = '/identity-provider/instances/' + p.alias, was = await call('GET', at); await (was ? call('PUT', at, { ...p, internalId: was.internalId }) : call('POST', '/identity-provider/instances', p)); return was; };
  const had = await put(provider); await put({ ...provider, alias: 'google-move', displayName: 'Google', linkOnly: true, hideOnLogin: true, config: { ...provider.config, syncMode: 'IMPORT', prompt: 'select_account' } });
  const name = 'google name', maps = await call('GET', '/identity-provider/instances/google/mappers'), old = maps.find(m => m.name === name), oidc = provider.providerId === 'oidc';
  const map = { name, identityProviderAlias: 'google', identityProviderMapper: oidc ? 'oidc-user-attribute-idp-mapper' : 'google-user-attribute-mapper', config: { syncMode: 'IMPORT', ...(oidc ? { claim: 'given_name', 'user.attribute': 'nickname' } : { jsonField: 'given_name', userAttribute: 'nickname' }) } };
  await (old ? call('PUT', `/identity-provider/instances/google/mappers/${old.id}`, { ...map, id: old.id }) : call('POST', '/identity-provider/instances/google/mappers', map));
  const step = (await call('GET', '/authentication/flows/first%20broker%20login/executions')).find(x => x.providerId === 'idp-review-profile'), config = { alias: 'review profile config', config: { 'update.profile.on.first.login': 'on' } };
  await (step.authenticationConfig ? call('PUT', '/authentication/config/' + step.authenticationConfig, { ...config, id: step.authenticationConfig }) : call('POST', `/authentication/executions/${step.id}/config`, config)); return !!had;
}
/** The game server's own way in, only to move an account to another Google address. */
export async function helper(call, secret) {
  const clientId = 'chess-server', body = { clientId, name: 'Game server', enabled: true, protocol: 'openid-connect', publicClient: false, secret, serviceAccountsEnabled: true, fullScopeAllowed: false, standardFlowEnabled: false, implicitFlowEnabled: false, directAccessGrantsEnabled: false }, find = async id => (await call('GET', '/clients?clientId=' + id))[0], had = await find(clientId);
  await (had ? call('PUT', '/clients/' + had.id, { ...had, ...body }) : call('POST', '/clients', body)); const me = await call('GET', `/clients/${(await find(clientId)).id}/service-account-user`), admin = await find('realm-management'), roles = (await call('GET', `/clients/${admin.id}/roles`)).filter(r => ['manage-users', 'view-users'].includes(r.name)); await call('POST', `/users/${me.id}/role-mappings/clients/${admin.id}`, roles);
  const id = (await find(clientId)).id; await call('POST', `/clients/${id}/scope-mappings/clients/${admin.id}`, roles); const scope = (await call('GET', '/client-scopes')).find(x => x.name === 'kc-admin-api'); if (scope) await call('PUT', `/clients/${id}/default-client-scopes/${scope.id}`); // newer versions only let clients with this scope in
}
/** Keeps one username for the owner. Until they have signed in once, a locked account holds it so nobody else can take it. */
export async function keep(call, { email, username }) {
  const holder = (await call('GET', '/users?exact=true&username=' + encodeURIComponent(username)))[0], owner = (await call('GET', '/users?exact=true&email=' + encodeURIComponent(email)))[0];
  if (owner && holder?.id === owner.id) return 'yours'; const held = holder && !holder.enabled && holder.attributes?.nickname?.[0] === 'Kept'; if (holder && !held) throw new Error(`@${username} already belongs to someone else.`);
  if (!owner) { if (!holder) await call('POST', '/users', { username, enabled: false, attributes: { nickname: ['Kept'] } }); return 'held'; }
  if (holder) await call('DELETE', '/users/' + holder.id); const full = await call('GET', '/users/' + owner.id); await call('PUT', '', { editUsernameAllowed: true }); // usernames are picked once, so this is only open for a moment
  try { await call('PUT', '/users/' + owner.id, { ...full, username, attributes: { ...full.attributes, nickname: full.attributes?.nickname ?? [username[0].toUpperCase() + username.slice(1)] } }); } finally { await call('PUT', '', { editUsernameAllowed: false }); } return 'yours';
}
