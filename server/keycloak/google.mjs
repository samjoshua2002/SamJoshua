// Used by google.sh.
const { GOOGLE_ID: clientId, GOOGLE_SECRET: clientSecret, SIGN_IN_URL = 'http://localhost:8080', KC_BOOTSTRAP_ADMIN_USERNAME: username, KC_BOOTSTRAP_ADMIN_PASSWORD: password } = process.env, base = SIGN_IN_URL.replace(/\/$/, '');
const stop = why => { console.error(why); process.exit(1); };
if (!clientId || !clientSecret) stop('Put GOOGLE_ID and GOOGLE_SECRET in local/google.env first.'); if (!username || !password) stop('The admin name and password are missing.');
const r = await fetch(base + '/realms/master/protocol/openid-connect/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'password', client_id: 'admin-cli', username, password }) }); if (!r.ok) stop(`The admin sign-in was refused (${r.status}).`);
const headers = { authorization: 'Bearer ' + (await r.json()).access_token, 'content-type': 'application/json' }, all = base + '/admin/realms/chess/identity-provider/instances';
const google = { alias: 'google', providerId: 'google', displayName: 'Google', enabled: true, trustEmail: true, storeToken: false, linkOnly: false, firstBrokerLoginFlowAlias: 'first broker login', config: { clientId, clientSecret, defaultScope: 'openid email profile', syncMode: 'IMPORT', useJwksUrl: 'true' } };
const had = (await fetch(all + '/google', { headers })).ok, done = await fetch(had ? all + '/google' : all, { method: had ? 'PUT' : 'POST', headers, body: JSON.stringify(google) });
if (!done.ok) stop(`That did not work (${done.status}): ${await done.text()}`); console.log(had ? 'Google sign-in is updated.' : 'Google sign-in is on.');
